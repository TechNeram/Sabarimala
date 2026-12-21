const ink='#132e2a', green='#05644f', muted='#576961',rule='#e2e8e4',white='#ffffff',gold='#e87b10',sea='#018f89'
const icons={
 rainCloud:'M6 15a4.5 4.5 0 1 1 .9-8.9A6 6 0 0 1 18 8a3.5 3.5 0 1 1 .5 7H18M8 14l-2 5m7-5-3 8m8-8-2 5',
 sunlight:'M16.5 12a4.5 4.5 0 1 0-9 0 4.5 4.5 0 1 0 9 0M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 warning:'M12 3 2 21H22ZM12 9V14M12 17V17.3',
 shield:'M12 2L21 6V12C21 17 17 20 12 22C7 20 3 17 3 12V6ZM9 12h6M12 9v6',
 play:'M6 4l13 8-13 8Z',pause:'M8 4v16M16 4v16',refresh:'M3 10a9 9 0 1 1 1 7M3 3v7h7',
 chart:'M3 3v18h18M7 17v-5M12 17V6M17 17V9',

 temple:'M12 1v2M6 7Q10 6 12 3Q14 6 18 7L6 7M8 8v2m8-2v2M2 12Q7 12 9 10H15Q17 12 22 12L2 12M5 13v7m4-7v7m6-7v7m4-7v7M3 20h18M1 23h22',
 layers:'M2 8L12 3L22 8L12 13ZM2 12l10 5 10-5M2 16l10 5 10-5',
 zoom:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5',
 people:'M14 8A4 4 0 1 1 6 8A4 4 0 1 1 14 8M3 21v-2Q3 15 8 15H12Q17 15 17 19V21M17 4Q23 8 17 12M19 15Q22 16 22 20',
 book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
 pin:'M20 10C20 15 12 22 12 22S4 15 4 10A8 8 0 0 1 20 10M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
 stairs:'M2 20H7V15H12V10H17V5H22',
 wc:'M7 3a1.5 1.5 0 1 0 .01 0M3 15v-4q0-3 4-3t4 3v4M5.6 13v8M8.4 13v8M17 3a1.5 1.5 0 1 0 .01 0M13 16l2-6q2-5 4 0l2 6zM16 16v5m2-5v5',
 meal:'M3 3v6q0 3 4 3t4-3V3M7 3v18M20 21V3q-5 2-5 11h5',
 water:'M12 2Q4 12 4 15A8 8 0 0 0 20 15Q20 12 12 2M8 15q.3 3 3 3',
 med:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
 bus:'M4 17V6Q4 3 8 3H16Q20 3 20 6V17Q20 19 18 19H6Q4 19 4 17M4 12h16M7 19v2m10-2v2M7 15h1m8 0h1M5 6h14',
 parking:'M21.5 12A9.5 9.5 0 1 1 2.5 12A9.5 9.5 0 1 1 21.5 12M10 17V7h3a3.1 3.1 0 0 1 0 6.2h-3',
 bed:'M3 4v16m0-4h18v4M3 12h18V9q0-2-3-2h-6v5M10 9a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
 info:'M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0M12 11v5M12 7.5v.5',
 up:'M6 14l6-6 6 6', down:'M6 10l6 6 6-6', next:'M10 6l6 6-6 6',
 plus:'M12 4v16M4 12h16', minus:'M4 12h16',cross:'M6 6l12 12M18 6L6 18',
 clock:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 6v6l4 2',
 walk:'M15 4A1.4 1.4 0 1 1 12.2 4A1.4 1.4 0 1 1 15 4M4 13l2-4 6-2 4 5h4M12 7l-2 7 5 3 1 5M10 14l-2 6-5 1',
 route:'M6 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M18 19a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1-5 0M6 5h11a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h11',
 settings:'M3 6H8M12 6H21M3 12H15M19 12H21M3 18H6M10 18H21M12 6a2 2 0 1 0 -4 0a2 2 0 1 0 4 0M19 12a2 2 0 1 0 -4 0a2 2 0 1 0 4 0M10 18a2 2 0 1 0 -4 0a2 2 0 1 0 4 0'
}
function icon(n,x,y,s=20,c=ink,lw=1.9){ctx.save();ctx.translate(x-s/2,y-s/2);ctx.scale(s/24,s/24);ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(new Path2D(icons[n]));ctx.restore()}
function rect(x,y,w,h,r,c,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();if(stroke){ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke()}}
function card(x,y,w,h,r=10,c=white){ctx.save();ctx.shadowColor='#00161033';ctx.shadowBlur=15;ctx.shadowOffsetY=3;rect(x,y,w,h,r,c);ctx.restore()}
function font(n=16,b=500){ctx.font=(b>=600?700:b<500?400:500)+' '+n+'px "Helvetica Neue",Arial,sans-serif'}
function textAt(t,x,y,n=16,b=500,c=ink,a='left'){font(n,b);ctx.textAlign=a;ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(translate(t),x,y+.35)}
