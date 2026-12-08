# 표정 시트(3x2, 마젠타) → 칸별 투명 PNG. 칸 크기 고정이라 모든 표정의 크기·바닥선이 같다
# 사용: python slice_sheet.py 시트.webp 출력폴더 [크기]
import sys, subprocess, json, numpy as np, os
src,outd=sys.argv[1],sys.argv[2]; size=int(sys.argv[3]) if len(sys.argv)>3 else 256
NAMES=['hi','yay','think','cheer','oops','explain']
j=json.loads(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json',src],capture_output=True,text=True).stdout)['streams'][0]
w,h=j['width'],j['height']
img=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout,np.uint8).reshape(h,w,3).astype(float)
R,G,B=img[...,0],img[...,1],img[...,2]
a=np.clip(1-(np.minimum(R,B)-G-25)/110,0,1)
M=np.array([255,0,255.]); out=img.copy(); part=(a>0)&(a<1)
out[part]=np.clip((img[part]-(1-a[part,None])*M)/a[part,None],0,255)
rgba=np.dstack([out,a*255]).astype(np.uint8)
cw,ch=w//3,h//2; s=max(cw,ch); os.makedirs(outd,exist_ok=True)
for i,n in enumerate(NAMES):
    r,c=divmod(i,3); cell=rgba[r*ch:(r+1)*ch, c*cw:(c+1)*cw]
    can=np.zeros((s,s,4),np.uint8); can[s-ch:, (s-cw)//2:(s-cw)//2+cw]=cell
    # 가장자리에 걸친 이웃 칸 조각 제거: 테두리 3px 안쪽 알파 0
    can[:, :3,3]=0; can[:, -3:,3]=0; can[:3,:,3]=0
    p=os.path.join(outd,n+'.png')
    subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',f'{s}x{s}','-i','-','-vf',f'scale={size}:{size}:flags=lanczos',p],input=can.tobytes(),check=True)
print('완료', NAMES)
