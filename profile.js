import { config } from './config.js';
import { accessSession } from './auth.js';
export function profilePage() {
  return `<div class="page-heading"><div><div class="eyebrow">SUA CONTA</div><h1>Meu perfil</h1><p>Atualize seus dados e sua foto de perfil.</p></div></div><section class="panel profile-editor"><form id="profile-form"><div class="profile-photo-row"><img id="profile-photo" alt="Sua foto de perfil" hidden><div><label for="profile-file">Foto do perfil</label><input id="profile-file" type="file" accept="image/png,image/jpeg,image/webp"><small>Escolha uma foto diferente da foto da sua conta Google. PNG, JPEG ou WebP, até 1 MB.</small></div></div><div class="profile-fields"><label>Nome completo<input name="name" maxlength="100" required autocomplete="name"></label><label>E-mail de contato<input name="email" type="email" maxlength="254" required autocomplete="email"></label><label>Telefone<input name="phone" type="tel" maxlength="30" autocomplete="tel"></label><label>Cidade<input name="city" maxlength="100" autocomplete="address-level2"></label><label>Cargo<input name="role" maxlength="80" autocomplete="organization-title"></label></div><p id="profile-status" role="status">Carregando perfil…</p><button class="primary" id="profile-save" type="submit" disabled>Salvar perfil</button><button class="secondary" id="profile-reload" type="button">Recarregar dados salvos</button></form></section>`;
}
async function request(method,body) {
  if(!config.profileApiUrl)throw new Error('O perfil ainda está sendo configurado.');
  const {accessToken}=await accessSession();
  const response=await fetch(`${config.profileApiUrl.replace(/\/$/,'')}/profile`,{method,headers:{Authorization:`Bearer ${accessToken}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
  const value=await response.json();
  if(!response.ok)throw new Error(value.message || 'Não foi possível carregar o perfil.');
  return value;
}
export function mountProfile() {
  const form=document.querySelector('#profile-form');
  if(!form)return;
  const status=form.querySelector('#profile-status'),save=form.querySelector('#profile-save'),reload=form.querySelector('#profile-reload'),file=form.querySelector('#profile-file'),img=form.querySelector('#profile-photo');
  let preview;
  const show=value=>{
    for(const key of ['name','email','phone','city','role'])form.elements[key].value=value[key] || '';
    img.hidden=!value.photoUrl; if(value.photoUrl)img.src=value.photoUrl;
    file.value='';
    if(preview){URL.revokeObjectURL(preview);preview=null;}
  };
  async function load() {
    save.disabled=true;reload.disabled=true;status.textContent='Carregando perfil…';
    try{show(await request('GET'));status.textContent='Dados carregados. Você pode editar seu perfil.';save.disabled=false;}
    catch(error){status.textContent=error.message;}
    finally{reload.disabled=false;}
  }
  file.addEventListener('change',()=>{
    const selected=file.files[0];if(!selected)return;
    if(selected.size>1024*1024 || !['image/png','image/jpeg','image/webp'].includes(selected.type)){file.value='';status.textContent='Escolha uma foto PNG, JPEG ou WebP de até 1 MB.';return;}
    if(preview)URL.revokeObjectURL(preview);preview=URL.createObjectURL(selected);img.src=preview;img.hidden=false;status.textContent='Foto selecionada. Clique em Salvar perfil para enviar.';
  });
  reload.addEventListener('click',load);
  form.addEventListener('submit',async event=>{
    event.preventDefault();save.disabled=true;reload.disabled=true;status.textContent='Salvando perfil…';
    try{
      const body=Object.fromEntries(['name','email','phone','city','role'].map(key=>[key,form.elements[key].value.trim()]));
      const selected=file.files[0];
      if(selected){const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Não foi possível ler a foto.'));reader.readAsDataURL(selected);});body.photo={contentType:selected.type,base64:data.split(',')[1]};}
      show(await request('PUT',body));status.textContent='Perfil salvo com sucesso. Seus dados e sua foto estão atualizados.';
    }catch(error){status.textContent=error.message;}
    finally{save.disabled=false;reload.disabled=false;}
  });
  load();
}
