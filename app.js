const SUPABASE_URL="https://nodneidkiozsntpnxcfe.supabase.co";
const SUPABASE_KEY="sb_publishable_HVQmwObvz08GG2cJzQ7Y3w_geFj-G3Z";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
let dados=[], categoria="litio", editId=null;

const nomes={litio:"Baterias de lítio",chumbo:"Baterias de chumbo ácido",polidora:"Polidoras",outras:"Enceradeiras"};
const esc=v=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const fmtDate=v=>v?new Date(v+"T00:00:00").toLocaleDateString("pt-BR"):"—";


let usuarioAtual=null;

document.addEventListener("DOMContentLoaded", async ()=>{
  renderTabs(); toggleAgua();
  const {data}=await db.auth.getSession();
  if(data.session) mostrarSistema(data.session.user);
  else mostrarLogin();
  db.auth.onAuthStateChange((_event,session)=>{
    if(session) mostrarSistema(session.user); else mostrarLogin();
  });
});

function mostrarLogin(){
  usuarioAtual=null;
  document.getElementById("loginScreen").style.display="flex";
  document.getElementById("appScreen").style.display="none";
}
async function mostrarSistema(user){
  usuarioAtual=user;
  document.getElementById("loginScreen").style.display="none";
  document.getElementById("appScreen").style.display="block";
  document.getElementById("status").textContent="Conectando...";
  await carregar();
}
function mensagemLogin(msg){
  document.getElementById("loginMsg").textContent=msg||"";
}
function traduzErro(e){
  const m=(e?.message||"").toLowerCase();
  if(m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if(m.includes("not confirmed")) return "E-mail ainda não confirmado. Abra o link enviado ao seu e-mail (veja o spam).";
  if(m.includes("fetch")||m.includes("network")) return "Sem conexão com o banco de dados. Verifique a internet ou se o projeto no Supabase está pausado.";
  return "Erro ao acessar: "+(e?.message||"desconhecido");
}
async function entrar(){
  mensagemLogin("");
  const email=document.getElementById("loginEmail").value.trim();
  const password=document.getElementById("loginPassword").value;
  if(!email||!password){mensagemLogin("Informe e-mail e senha.");return;}
  const {error}=await db.auth.signInWithPassword({email,password});
  if(error) mensagemLogin(traduzErro(error));
}
async function criarConta(){
  mensagemLogin("");
  const email=document.getElementById("loginEmail").value.trim();
  const password=document.getElementById("loginPassword").value;
  if(!email||!password){mensagemLogin("Informe e-mail e senha para criar a conta.");return;}
  if(password.length<6){mensagemLogin("A senha precisa ter pelo menos 6 caracteres.");return;}
  const {data,error}=await db.auth.signUp({email,password});
  if(error){mensagemLogin(traduzErro(error));return;}
  if(data.session) mensagemLogin("");
  else mensagemLogin("Conta criada. Verifique seu e-mail para confirmar o cadastro e depois entre.");
}
async function sair(){await db.auth.signOut();}

function renderTabs(){
 document.getElementById("tabs").innerHTML=Object.entries(nomes).map(([k,n])=>`<button class="tab ${categoria===k?"active":""}" onclick="categoria='${k}';renderTabs();render()">${n}</button>`).join("");
}
async function carregar(){
 if(!usuarioAtual) return;
 document.getElementById("status").textContent="Atualizando...";
 const {data,error}=await db.from("maquinas").select("*").order("codigo",{ascending:true});
 if(error){console.error(error);document.getElementById("status").textContent="Erro de conexão";return;}
 dados=data||[]; popularFiltros(); render(); document.getElementById("status").textContent=`Online • ${dados.length} máquinas`;
}
function popularFiltros(){
 const clientes=[...new Set(dados.map(x=>x.cliente).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const tecnicos=[...new Set(dados.map(x=>x.tecnico).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const cf=document.getElementById("clienteFiltro"),tf=document.getElementById("tecnicoFiltro");
 const oldc=cf.value,oldt=tf.value;
 cf.innerHTML='<option value="">Todos os clientes</option>'+clientes.map(x=>`<option>${esc(x)}</option>`).join("");
 tf.innerHTML='<option value="">Todos os técnicos</option>'+tecnicos.map(x=>`<option>${esc(x)}</option>`).join("");
 cf.value=oldc;tf.value=oldt;
}
const PRAZO_AGUA=30;
let soVencidas=false, soPrev=false;
const sel=new Set();
const PRAZO_PREV=15;
let visiveis=[];
const hoje=()=>new Date().toLocaleDateString("sv-SE");
const diasPrev=x=>x.data_preventiva?Math.round((new Date(hoje()+"T00:00:00")-new Date(x.data_preventiva+"T00:00:00"))/864e5):null;
const prevVencida=x=>x.categoria==="chumbo"&&(diasPrev(x)===null||diasPrev(x)>=PRAZO_PREV);
function diasAgua(x){return x.data_agua?Math.floor((Date.now()-new Date(x.data_agua+"T00:00:00"))/864e5):null;}
function vencida(x){return x.categoria==="chumbo"&&(diasAgua(x)===null||diasAgua(x)>PRAZO_AGUA);}
function render(){
 const $=id=>document.getElementById(id);
 const q=$("busca").value.toLowerCase().trim(), cf=$("clienteFiltro").value, tf=$("tecnicoFiltro").value;
 const base=dados.filter(x=>x.categoria===categoria&&(!q||[x.cliente,x.loja,x.endereco,x.equipamento,x.numero_serie,x.codigo,x.observacao].join(" ").toLowerCase().includes(q))&&(!cf||x.cliente===cf)&&(!tf||x.tecnico===tf)).sort((a,b)=>String(a.codigo).localeCompare(String(b.codigo),"pt-BR",{numeric:true}));
 const atrasadas=base.filter(vencida).length;
 if(categoria!=="chumbo") soVencidas=soPrev=false;
 const pendPrev=base.filter(prevVencida).length;
 const lista=base.filter(x=>(!soVencidas||vencida(x))&&(!soPrev||prevVencida(x)));
 visiveis=lista;
 $("summary").innerHTML=`<span><b>${lista.length}</b> máquinas</span>`+(categoria==="chumbo"?`<button class="alerta ${soPrev?"on":""}" onclick="soPrev=!soPrev;render()">${pendPrev} com preventiva vencida</button><button class="btn" onclick="selecionarLista()">Selecionar todas</button><button class="alerta ${soVencidas?"on":""}" onclick="soVencidas=!soVencidas;render()">${atrasadas} com água pendente</button>`:"");
 if(!lista.length){$("tabela").innerHTML='<div class="empty">Nenhuma máquina encontrada. Limpe a busca ou os filtros.</div>';return;}
 const item=(r,v)=>v?`<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`:"";
 $("tabela").innerHTML=lista.map(x=>{
  const d=diasAgua(x);
  const agua=x.categoria!=="chumbo"?"":`<p class="agua ${vencida(x)?"ruim":"ok"}">${d===null?"Sem data de água registrada":`Água em ${fmtDate(x.data_agua)} (há ${d} dias)`}</p>`;
  const dp=diasPrev(x);
  const prev=x.categoria!=="chumbo"?"":`<p class="agua ${prevVencida(x)?"ruim":"ok"}">${dp===null?"Preventiva sem data":prevVencida(x)?`Preventiva vencida (última há ${dp} dias)`:`Próxima preventiva em ${PRAZO_PREV-dp} dias`}</p>`;
  return `<article class="card ${x.categoria==="chumbo"?(vencida(x)?"ruim":"ok"):""}">
${x.categoria!=="chumbo"?"":`<label class="sel"><input type="checkbox" ${sel.has(x.id)?"checked":""} onchange="marcar('${x.id}',this.checked)"> Selecionar</label>`}
<header><h3>${esc(x.equipamento)}</h3><small>Cód. ${esc(String(x.codigo??"").replace(/\.0$/,""))}</small></header>
<strong>${esc(x.loja)}</strong><span class="muted">${esc(x.cliente)}</span>
${x.endereco?`<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.endereco)}">${esc(x.endereco)}</a>`:""}
${prev}${agua}<dl>${item("Série / AF",x.numero_serie)}${item("Horímetro",x.horimetro)}${x.categoria==="chumbo"?item("Preventiva",x.preventiva):""}${item("Técnico",x.tecnico)}</dl>
${x.observacao?`<details><summary>Observação</summary><p>${esc(x.observacao)}</p></details>`:""}
<footer><button onclick="editar('${x.id}')">Editar</button><button class="del" onclick="excluir('${x.id}')">Excluir</button></footer></article>`;}).join("");
}
function abrirNovo(){
 editId=null; document.getElementById("modalTitulo").textContent="Nova máquina"; limparForm(); document.getElementById("f_categoria").value=categoria; toggleAgua(); document.getElementById("modal").classList.add("show");
}
function editar(id){
 const x=dados.find(y=>y.id===id);if(!x)return;editId=id;document.getElementById("modalTitulo").textContent="Editar máquina";
 const map={categoria:"f_categoria",tecnico:"f_tecnico",codigo:"f_codigo",cliente:"f_cliente",loja:"f_loja",endereco:"f_endereco",equipamento:"f_equipamento",numero_serie:"f_serie",horimetro:"f_horimetro",preventiva:"f_preventiva",observacao:"f_observacao",data_agua:"f_data_agua",data_preventiva:"f_data_preventiva"};
 for(const [k,id2] of Object.entries(map))document.getElementById(id2).value=x[k]??"";
 document.getElementById("f_agua").checked=!!x.agua_baterias; toggleAgua(); document.getElementById("modal").classList.add("show");
}
function limparForm(){["f_tecnico","f_codigo","f_cliente","f_loja","f_endereco","f_equipamento","f_serie","f_horimetro","f_preventiva","f_observacao","f_data_agua","f_data_preventiva"].forEach(id=>document.getElementById(id).value="");document.getElementById("f_agua").checked=false;}
function toggleAgua(){const show=document.getElementById("f_categoria").value==="chumbo";document.getElementById("aguaBox").style.display=show?"block":"none";document.getElementById("aguaCheckBox").style.display=show?"block":"none";["f_preventiva","f_data_preventiva"].forEach(id=>document.getElementById(id).closest(".field").style.display=show?"":"none");}
document.getElementById("f_categoria").addEventListener("change",toggleAgua);
function fecharModal(){document.getElementById("modal").classList.remove("show");}
async function salvar(){
 const obj={categoria:document.getElementById("f_categoria").value,tecnico:document.getElementById("f_tecnico").value.trim(),codigo:document.getElementById("f_codigo").value.trim(),cliente:document.getElementById("f_cliente").value.trim(),loja:document.getElementById("f_loja").value.trim(),endereco:document.getElementById("f_endereco").value.trim(),equipamento:document.getElementById("f_equipamento").value.trim(),numero_serie:document.getElementById("f_serie").value.trim(),horimetro:document.getElementById("f_horimetro").value.trim(),preventiva:document.getElementById("f_preventiva").value.trim(),observacao:document.getElementById("f_observacao").value.trim(),data_agua:document.getElementById("f_data_agua").value||null,agua_baterias:document.getElementById("f_agua").checked,data_preventiva:document.getElementById("f_data_preventiva").value||null};
 if(!obj.cliente||!obj.loja||!obj.equipamento){alert("Preencha pelo menos Cliente, Loja e Equipamento.");return;}
 let result;
 if(editId)result=await db.from("maquinas").update(obj).eq("id",editId); else result=await db.from("maquinas").insert(obj);
 if(result.error){alert("Não foi possível salvar: "+result.error.message);return;}
 fecharModal();await carregar();
}
async function excluir(id){
 const x=dados.find(y=>y.id===id);if(!confirm(`Excluir a máquina ${x?.equipamento||""} da loja ${x?.loja||""}?`))return;
 const {error}=await db.from("maquinas").delete().eq("id",id);if(error){alert("Erro ao excluir: "+error.message);return;}await carregar();
}
setInterval(carregar,30000);

function barra(){
 document.getElementById("barra").style.display=sel.size?"flex":"none";
 document.getElementById("qtd").textContent=`${sel.size} selecionada(s)`;
}
function marcar(id,v){v?sel.add(id):sel.delete(id);barra();}
function selecionarLista(){visiveis.forEach(x=>sel.add(x.id));barra();render();}
function limparSelecao(){sel.clear();barra();render();}
function gerarMensagem(){
 const itens=dados.filter(x=>sel.has(x.id));
 if(!itens.length)return;
 let msg;
 if(itens.length===1){
  msg=`Bom dia todos!! Abrir uma preventiva para a loja ${itens[0].loja} e a máquina ${itens[0].equipamento}`;
 }else{
  const lojas={};
  itens.forEach(x=>(lojas[x.loja]??=[]).push(x.equipamento+(x.numero_serie?` (série ${x.numero_serie})`:"")));
  msg="Bom dia todos!! Abrir uma preventiva para as lojas e máquinas abaixo:\n\n"+Object.entries(lojas).map(([l,m])=>`*${l}*\n`+m.map(n=>`- ${n}`).join("\n")).join("\n\n");
 }
 document.getElementById("msgTexto").value=msg;
 document.getElementById("msgModal").classList.add("show");
}
function fecharMensagem(){document.getElementById("msgModal").classList.remove("show");}
function abrirWhats(){window.open("https://wa.me/?text="+encodeURIComponent(document.getElementById("msgTexto").value),"_blank");}
async function copiarMensagem(){await navigator.clipboard.writeText(document.getElementById("msgTexto").value);alert("Mensagem copiada.");}
async function registrarPreventiva(){
 if(!confirm(`Registrar a preventiva de hoje em ${sel.size} máquina(s)?`))return;
 const {error}=await db.from("maquinas").update({data_preventiva:hoje()}).in("id",[...sel]);
 if(error){alert("Não foi possível registrar: "+error.message);return;}
 fecharMensagem();sel.clear();barra();await carregar();
}
