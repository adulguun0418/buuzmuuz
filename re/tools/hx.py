import sys,pefile
pe=pefile.PE(sys.argv[1]);img=pe.get_memory_mapped_image()
a=int(sys.argv[2],16);n=int(sys.argv[3],16)
for o in range(a,a+n,16):
    b=img[o:o+16];print(f'{o:05x}: '+' '.join(f'{x:02x}' for x in b)+'  '+''.join(chr(x) if 32<=x<127 else '.' for x in b))
