const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const tokens = JSON.parse(fs.readFileSync(path.join(__dirname,'tokens.json'),'utf8'));
const luminance = hex => {
  const values=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return values[0]*0.2126+values[1]*0.7152+values[2]*0.0722;
};
const contrast=(a,b)=>{const values=[luminance(a),luminance(b)].sort((a,b)=>b-a);return(values[0]+0.05)/(values[1]+0.05);};
const results=[];
for(const [theme,t] of Object.entries(tokens.colors)) {
  for(const [foreground,background,threshold] of [
    ['foreground','canvas',4.5],['mutedForeground','canvas',4.5],['mutedForeground','surface',4.5],
    ['onPrimary','primary',4.5],['onPrimary','primaryHover',4.5],['onPrimary','primaryActive',4.5],
    ['primary','selection',4.5],['success','successSurface',4.5],['warning','warningSurface',4.5],
    ['error','errorSurface',4.5],['onDestructiveButton','destructiveButton',4.5],
    ['inputBoundary','canvas',3],['focus','canvas',3],['focus','surface',3]
  ]) {
    const ratio=contrast(t[foreground],t[background]);
    results.push({theme,foreground,background,ratio:Number(ratio.toFixed(2)),threshold,pass:ratio>=threshold});
    assert.ok(ratio>=threshold,`${theme} ${foreground}/${background}: ${ratio}`);
  }
}
fs.writeFileSync(path.join(__dirname,'contrast-verification.json'),JSON.stringify({date:'2026-10-06',method:'sRGB relative luminance; specified opaque token pairs only, not full accessibility conformance',results},null,2));
console.log(`${results.length} specified light/dark contrast pairs passed.`);
