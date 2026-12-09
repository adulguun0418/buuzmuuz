import sys,pefile,capstone,json
from capstone import x86
pe=pefile.PE(sys.argv[1]);img=pe.get_memory_mapped_image();base=pe.OPTIONAL_HEADER.ImageBase
strs={}
o=0x3300
while o<0x3828:
    e=img.index(b'\0',o)
    if e>o:
        try: strs[base+o]=img[o:e].decode('utf8')
        except: pass
    o=(e+4)&~3 if e>o else o+4
md=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_64);md.detail=True
R=lambda ins,r: ins.reg_name(capstone.x86.X86_REG_INVALID if r==0 else r)
canon={}
for b in ['ax','bx','cx','dx','si','di','bp','sp']:
    for v in ('r'+b,'e'+b,b): canon[v]='r'+b
for i in range(8,16):
    for s in ('','d','w','b'): canon[f'r{i}{s}']=f'r{i}'
canon.update({'sil':'rsi','dil':'rdi','bpl':'rbp','al':'rax','bl':'rbx','cl':'rcx','dl':'rdx'})
reg={};out=[]
for ins in md.disasm(img[0x4ddc:0x55ec],base+0x4ddc):
    ops=ins.operands;mn=ins.mnemonic
    if mn in('mov','lea','xor') and len(ops)==2 and ops[0].type==1:
        d=canon.get(ins.reg_name(ops[0].reg))
        s=ops[1]
        if mn=='xor' and s.type==1 and s.reg==ops[0].reg: reg[d]=0
        elif mn=='mov' and s.type==2: reg[d]=s.imm
        elif mn=='mov' and s.type==1: reg[d]=reg.get(canon.get(ins.reg_name(s.reg)))
        elif mn=='lea' and s.mem.base==x86.X86_REG_RIP: reg[d]=strs.get(ins.address+ins.size+s.mem.disp,'?')
        elif mn=='lea' and s.mem.index==0:
            v=reg.get(canon.get(ins.reg_name(s.mem.base)));reg[d]=v+s.mem.disp if isinstance(v,int) else None
        else: reg[d]=None
    elif mn=='call':
        if ins.op_str=='0x180005640': out.append((reg.get('rdx'),reg.get('r8'),reg.get('r9')))
        for r in('rax','rcx','rdx','r8','r9','r10','r11'): reg[r]=None
for x in out: print(f'{x[0]!s:5} -> {x[1]!s:4} flags={x[2]}')
json.dump(out,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False)
