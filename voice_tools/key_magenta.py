# 마젠타 배경 지우기: python key_magenta.py 입력이미지 출력.png [크기]
import sys, subprocess, numpy as np, json
FF='ffmpeg'
src,dst=sys.argv[1],sys.argv[2]; size=int(sys.argv[3]) if len(sys.argv)>3 else 512
info=subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json',src],capture_output=True,text=True).stdout
w=json.loads(info)['streams'][0]['width']; h=json.loads(info)['streams'][0]['height']
raw=subprocess.run([FF,'-v','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
img=np.frombuffer(raw,np.uint8).reshape(h,w,3).astype(float)
R,G,B=img[...,0],img[...,1],img[...,2]
m=np.minimum(R,B)-G                        # 마젠타다움
a=np.clip(1-(m-25)/110,0,1)                # 배경·보라 그림자는 0
M=np.array([255,0,255.])
out=img.copy(); part=(a>0)&(a<1)
out[part]=np.clip((img[part]-(1-a[part,None])*M)/a[part,None],0,255)  # 가장자리 분홍 번짐 제거
ys,xs=np.where(a>0.5); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
pad=int(0.04*max(y1-y0,x1-x0)); y0=max(0,y0-pad);x0=max(0,x0-pad);y1=min(h-1,y1+pad);x1=min(w-1,x1+pad)
rgba=np.dstack([out,a*255])[y0:y1+1,x0:x1+1].astype(np.uint8)
hh,ww=rgba.shape[:2]; s=max(hh,ww); can=np.zeros((s,s,4),np.uint8); oy,ox=(s-hh)//2,s-ww and (s-ww)//2; can[oy:oy+hh,ox:ox+ww]=rgba
subprocess.run([FF,'-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',f'{s}x{s}','-i','-','-vf',f'scale={size}:{size}:flags=lanczos',dst],input=can.tobytes(),check=True)
print(dst,'완료', f'{size}px')
