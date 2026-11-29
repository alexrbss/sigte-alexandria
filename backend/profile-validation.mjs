export function parseProfile(body) {
  let input;
  try { input=JSON.parse(body); } catch { throw new Error('Envie um perfil JSON válido.'); }
  if(!input || typeof input!=='object' || Array.isArray(input)) throw new Error('Perfil inválido.');
  const fields={name:100,email:254,phone:30,city:100,role:80};
  const profile={};
  for(const [key,max] of Object.entries(fields)) {
    const value=input[key] ?? '';
    if(typeof value!=='string' || value.length>max || /[\x00-\x1f]/.test(value)) throw new Error(`Campo ${key} inválido.`);
    profile[key]=value.trim();
  }
  if(!profile.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) throw new Error('Informe nome e e-mail válidos.');
  let photo;
  if(input.photo!=null) {
    const p=input.photo;
    if(!p || typeof p.base64!=='string' || p.base64.length>1400000 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(p.base64)) throw new Error('Foto inválida.');
    const bytes=Buffer.from(p.base64,'base64');
    const png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpeg=bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
    const webp=bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP';
    const type=png?'image/png':jpeg?'image/jpeg':webp?'image/webp':null;
    if(!type || p.contentType!==type || bytes.length>1024*1024) throw new Error('Use uma foto PNG, JPEG ou WebP de até 1 MB.');
    photo={bytes,contentType:type,extension:png?'png':jpeg?'jpg':'webp'};
  }
  return {profile,photo};
}
