"""Inspect one-second RMS, peak position, centroid and sub-bass before mixing."""
from stems import *
import sys
for path in sorted(Path(sys.argv[1]).glob('PV01*.wav')):
 x,r=sf.read(path,dtype='float32')
 spec=np.abs(np.fft.rfft(x))**2
 print(path.stem,round(np.abs(x).argmax()/r,2),round(db(np.std(x)),1),round(np.dot(spec,np.fft.rfftfreq(len(x),1/r))/spec.sum()),[round(db(np.std(x[j:j+r//2]))) for j in range(0,len(x),r//2)])
