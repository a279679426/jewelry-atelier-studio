export function imageDimensions(b){
 if(b.length>=24&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
 if(b[0]===255&&b[1]===216){let p=2;while(p+4<b.length){if(b[p]!==255){p++;continue;}const marker=b[p+1];p+=2;if(marker===217||marker===218)break;if(marker===0||marker===216||marker===1||(marker>=208&&marker<=215))continue;const length=b.readUInt16BE(p);if(length<2||p+length>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&length>=7)return {width:b.readUInt16BE(p+5),height:b.readUInt16BE(p+3)};p+=length;}}
 if(b.length>=30&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
  const type=b.toString('ascii',12,16);if(type==='VP8X')return {width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};
  if(type==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42)return {width:b.readUInt16LE(26)&16383,height:b.readUInt16LE(28)&16383};
  if(type==='VP8L'&&b[20]===47){const n=b.readUInt32LE(21);return {width:1+(n&16383),height:1+((n>>>14)&16383)};}
 }
 return null;
}
