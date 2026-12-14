from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter,Options
from fontTools.varLib.instancer import instantiateVariableFont
from sound import work, timeline
def makefont():
 path=work/'type'
 path.mkdir(exist_ok=True)
 f=TTFont('video/cut/SourceHanSansHC-VF.otf')
 opts=Options()
 opts.name_IDs=['*']
 subset=Subsetter(options=opts)
 subset.populate(text=timeline+'太子　廣東道裝修前實拍裝修後3D模擬主睡房客廳望窗入口浴室0123456789 /')
 subset.subset(f)
 instantiateVariableFont(f,{'wght':500},inplace=True,downgradeCFF2=True)
 for rec in f['name'].names:
  s={1:'Noon HK Medium',2:'Regular',4:'Noon HK Medium',6:'NoonHK-Medium',16:'Noon HK Medium',17:'Regular'}.get(rec.nameID)
  if s:rec.string=s.encode(rec.getEncoding())
 f['OS/2'].usWeightClass=500
 f.save(path/'HC500.otf')
if __name__=='__main__':makefont()
