import sys,pefile,capstone,struct
from capstone import x86
pe=pefile.PE(sys.argv[1]);img=pe.get_memory_mapped_image();base=pe.OPTIONAL_HEADER.ImageBase
strs={}
o=0x3600
while o<0x3828:
    e=img.index(b'\0',o)
    if e>o: strs[base+o]=img[o:e].decode('utf8','replace')
    o=(e+4)&~3 if e>o else o+4
md=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_64);md.detail=True;md.skipdata=True
pd=[s for s in pe.sections if s.Name.startswith(b'.pdata')][0].get_data()
funcs=sorted({struct.unpack_from('<II',pd,i)[:2] for i in range(0,len(pd)-11,12) if struct.unpack_from('<I',pd,i)[0]})
for b,e in funcs:
    for ins in md.disasm(img[b:e],base+b):
        for op in ins.operands:
            if op.type==x86.X86_OP_MEM and op.mem.base==x86.X86_REG_RIP:
                t=ins.address+ins.size+op.mem.disp
                if t in strs: print(f'{base+b:x} {ins.address:x} {ins.mnemonic} {ins.reg_name(ins.operands[0].reg) if ins.operands[0].type==1 else ""} -> {strs[t]}')
