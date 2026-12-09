import sys,pefile,capstone
pe=pefile.PE(sys.argv[1]);base=pe.OPTIONAL_HEADER.ImageBase;img=pe.get_memory_mapped_image()
md=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_64);md.skipdata=True
a=int(sys.argv[2],16);n=int(sys.argv[3],0)
for i,ins in enumerate(md.disasm(img[a-base:a-base+n],a)):
    print(f'{ins.address:x}: {ins.mnemonic} {ins.op_str}')
    if ins.mnemonic=='ret' and len(sys.argv)<5: break
