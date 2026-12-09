import sys, pefile, capstone, re, struct
pe = pefile.PE(sys.argv[1]); base = pe.OPTIONAL_HEADER.ImageBase
md = capstone.Cs(capstone.CS_ARCH_X86, capstone.CS_MODE_64); md.skipdata=True
pd=[s for s in pe.sections if s.Name.startswith(b'.pdata')][0].get_data()
funcs=sorted({struct.unpack_from('<II',pd,i)[:2] for i in range(0,len(pd)-11,12) if struct.unpack_from('<I',pd,i)[0]})
img=pe.get_memory_mapped_image()
out=open(sys.argv[2],'w',encoding='utf-8')
for b,e in funcs:
    out.write(f'\n==== func {base+b:x} - {base+e:x}\n')
    for ins in md.disasm(img[b:e], base+b):
        note=''
        for m in re.finditer(r'0x([0-9a-f]+)', ins.op_str):
            v=int(m.group(1),16)
            if 0x400<=v<=0x4ff: note+=f' ; U+{v:04X} {chr(v)}'
            elif ins.mnemonic in('cmp','mov','sub','add') and 0x20<v<0x7f and ',' in ins.op_str: note+=f" ; '{chr(v)}'"
        out.write(f'{ins.address:x}: {ins.mnemonic} {ins.op_str}{note}\n')
print(len(funcs),'funcs')
