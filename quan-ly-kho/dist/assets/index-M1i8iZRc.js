(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))a(n);new MutationObserver(n=>{for(const r of n)if(r.type==="childList")for(const l of r.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&a(l)}).observe(document,{childList:!0,subtree:!0});function o(n){const r={};return n.integrity&&(r.integrity=n.integrity),n.referrerPolicy&&(r.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?r.credentials="include":n.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function a(n){if(n.ep)return;n.ep=!0;const r=o(n);fetch(n.href,r)}})();function Je(){return{warehouses:[{id:"wh_chinh",code:"KHO-CHINH",name:"Kho chính",address:"",manager:"",note:"",active:!0}],products:[],partners:[],documents:[],auditLogs:[]}}function Ye(e){return`${e?`${e}_`:""}${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}function Xt(){const e=new Date,t=e.getFullYear(),o=String(e.getMonth()+1).padStart(2,"0"),a=String(e.getDate()).padStart(2,"0");return`${t}-${o}-${a}`}function Ze(e){return`${(e||Xt()).slice(0,7)}-01`}function tn(){return new Date().toISOString()}function en(e){if(!e)return"";const t=String(e).slice(0,10).split("-");return t.length!==3?e:`${t[2]}/${t[1]}/${t[0]}`}function nn(e){if(!e)return"";const t=new Date(e);if(Number.isNaN(t.getTime()))return String(e);const o=String(t.getDate()).padStart(2,"0"),a=String(t.getMonth()+1).padStart(2,"0"),n=t.getFullYear(),r=String(t.getHours()).padStart(2,"0"),l=String(t.getMinutes()).padStart(2,"0");return`${o}/${a}/${n} ${r}:${l}`}function Se(e){return String(e||Xt()).slice(0,10).replace(/-/g,"")}function an(e){const t=Math.round(Number(e)||0),o=t<0?"-":"",a=Math.abs(t);return o+a.toString().replace(/\B(?=(\d{3})+(?!\d))/g,".")}function on(e){const t=Number(e)||0,o=Math.round(t*1e3)/1e3;if(Math.abs(o)<1e-9)return"0";const a=o<0?"-":"",n=Math.abs(o).toString().split("."),r=n[0].replace(/\B(?=(\d{3})+(?!\d))/g,".");return n[1]?`${a}${r},${n[1]}`:`${a}${r}`}function sn(e,t=0){if(typeof e=="number")return Number.isFinite(e)?e:t;if(e==null)return t;let o=String(e).trim();if(!o)return t;o=o.replace(/\s+/g,""),o.includes(".")&&o.includes(",")?o.lastIndexOf(",")>o.lastIndexOf(".")?o=o.replace(/\./g,"").replace(",","."):o=o.replace(/,/g,""):o.includes(",")?/^-?\d{1,3}(,\d{3})+$/.test(o)?o=o.replace(/,/g,""):o=o.replace(",","."):o.includes(".")&&/^-?\d{1,3}(\.\d{3})+$/.test(o)&&(o=o.replace(/\./g,""));const a=Number(o);return Number.isFinite(a)?a:t}function rn(e){return e==null?"":String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function xe(e){return String(e||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim()}function ln(e){if(!e)return"";const t=(e.locationShelf||"").trim(),o=(e.locationBox||"").trim();return t&&o?`${t} - ${o}`:t||o||(e.locationNote||"").trim()||"—"}function cn(e,t,o){const a=Se(t),n=`${e}-${a}-`;let r=0;return(o||[]).forEach(l=>{if(l&&typeof l.docNo=="string"&&l.docNo.startsWith(n)){const c=l.docNo.slice(n.length),u=parseInt(c,10);!Number.isNaN(u)&&u>r&&(r=u)}}),n+String(r+1).padStart(3,"0")}function dn(e){const t=Math.round(Math.abs(Number(e)||0));if(t===0)return"Không đồng";const o=["không","một","hai","ba","bốn","năm","sáu","bảy","tám","chín"],a=["","nghìn","triệu","tỷ","nghìn tỷ","triệu tỷ"];function n(d,f){const b=Math.floor(d/100),i=Math.floor(d%100/10),p=d%10,v=[];return(b>0||f)&&v.push(`${o[b]} trăm`),i>1?(v.push(`${o[i]} mươi`),p===1?v.push("mốt"):p===5?v.push("lăm"):p>0&&v.push(o[p])):i===1?(v.push("mười"),p===5?v.push("lăm"):p>0&&v.push(o[p])):i===0&&p>0&&((b>0||f)&&v.push("lẻ"),v.push(o[p])),v.join(" ")}const r=[];let l=t;for(;l>0;)r.push(l%1e3),l=Math.floor(l/1e3);const c=[];for(let d=r.length-1;d>=0;d--){const f=r[d];if(f>0){const b=d<r.length-1;c.push(n(f,b)+(a[d]?` ${a[d]}`:""))}}const u=c.join(" ").replace(/\s+/g," ").trim(),y=u.charAt(0).toUpperCase()+u.slice(1);return`${Number(e)<0?`Âm ${y.toLowerCase()}`:y} đồng`}function un(e){if(!e)return[];const t=String(e).replace(/^\uFEFF/,""),o=t.split(/\r?\n/)[0]||"",a=(o.match(/,/g)||[]).length,r=(o.match(/;/g)||[]).length>a?";":",",l=[];let c=[],u="",y=!1;for(let d=0;d<t.length;d++){const f=t[d];y?f==='"'?t[d+1]==='"'?(u+='"',d++):y=!1:u+=f:f==='"'?y=!0:f===r?(c.push(u.trim()),u=""):f===`
`?(c.push(u.trim()),c.some(b=>b!=="")&&l.push(c),c=[],u=""):f!=="\r"&&(u+=f)}return(u.length>0||c.length>0)&&(c.push(u.trim()),c.some(d=>d!=="")&&l.push(c)),l}const hn=[];function pn(e,t){const o={},a=[];function n(r){const l=String(r||"").trim();if(!l)return;const c=xe(l);o[c]||(o[c]=!0,a.push(l))}return(e&&e.products||[]).forEach(r=>n(r&&r.unit)),(t||[]).forEach(n),a}function mn(e,t){const o=URL.createObjectURL(e),a=document.createElement("a");a.href=o,a.download=t,document.body.appendChild(a),a.click(),setTimeout(()=>{document.body.removeChild(a),URL.revokeObjectURL(o)},300)}const h={uid:Ye,todayISO:Xt,firstDayOfMonthISO:Ze,nowTimestamp:tn,formatDateVN:en,formatDateTimeVN:nn,compactDate:Se,formatMoney:an,formatQty:on,parseNumber:sn,escapeHTML:rn,normalizeText:xe,formatLocation:ln,generateDocNo:cn,numberToVietnameseWords:dn,parseCSV:un,DEFAULT_UNITS:hn,getUnitSuggestions:pn,downloadBlob:mn},J=1e-6;function fe(e){switch(e){case"DK":return 0;case"PN":return 1;case"CK":return 2;case"PX":return 3;case"KK":return 4;default:return 9}}function Ne(e){return(e||[]).filter(t=>t&&t.status==="APPROVED").slice().sort((t,o)=>{const a=String(t.docDate||""),n=String(o.docDate||"");if(a!==n)return a<n?-1:1;const r=fe(t.type),l=fe(o.type);if(r!==l)return r-l;const c=String(t.approvedAt||t.createdAt||""),u=String(o.approvedAt||o.createdAt||"");return c!==u?c<u?-1:1:String(t.docNo||"").localeCompare(String(o.docNo||""))})}function wt(e,t,o){const a=`${t}::${o}`;return e[a]||(e[a]={warehouseId:t,productId:o,qty:0,value:0}),e[a]}function dt(e,t={}){const o=t.maxDate||null,a=Ne(e.documents||[]),n={};(e.products||[]).forEach(i=>{n[i.id]=i});const r={};(e.warehouses||[]).forEach(i=>{r[i.id]=i});const l={};(e.partners||[]).forEach(i=>{l[i.id]=i});const c={},u=[];let y=null;function d(i,p,v,s){if(y)return;const I=n[p]||{},$=r[i]||{};y={warehouseId:i,warehouseName:$.name||i,productId:p,sku:I.sku||p,productName:I.name||"",balanceQty:Math.round(v*1e3)/1e3,docNo:s.docNo,docDate:s.docDate}}for(let i=0;i<a.length;i++){const p=a[i];if(o&&String(p.docDate||"")>o)break;const v=Array.isArray(p.lines)?p.lines:[];if(p.type==="DK"||p.type==="PN"){const s=p.type==="DK",I=s?null:l[p.supplierId],$=s?"Số dư đầu kỳ":I?I.name:"Nhập kho";for(let w=0;w<v.length;w++){const k=v[w],m=Number(k.qty)||0;if(m<=0)continue;const g=k.warehouseId||p.warehouseId,S=Number(k.unitPrice)||0,H=Math.round(m*S),Q=wt(c,g,k.productId);Q.qty+=m,Q.value+=H,u.push({docId:p.id,docNo:p.docNo,docType:p.type,subType:s?"DK_OPEN":"PN_IN",typeLabel:s?"Số dư đầu kỳ":"Nhập kho",isOpening:s,docDate:p.docDate,warehouseId:g,productId:k.productId,partnerOrDesc:$,inQty:m,inPrice:S,inAmount:H,outQty:0,outPrice:0,outAmount:0,costAmount:0,isInternalTransfer:!1,balanceQty:Q.qty,balanceValue:Q.value,note:k.note||p.note||""})}}else if(p.type==="PX"){const s=l[p.receiverId],I=(s?s.name:"Xuất kho")+(p.reason?` (${p.reason})`:"");for(let $=0;$<v.length;$++){const w=v[$],k=Number(w.qty)||0;if(k<=0)continue;const m=p.warehouseId,g=wt(c,m,w.productId),S=g.qty>J?g.value/g.qty:0;g.qty-k<-J&&d(m,w.productId,g.qty-k,p);const H=Number(w.unitPrice)>=0?Number(w.unitPrice):Math.round(S),Q=Math.round(k*H);let z;Math.abs(g.qty-k)<=J||g.qty<=k?z=g.value:w.manualPrice?z=Math.min(g.value,Math.round(k*S)):z=Math.min(g.value,Q),g.qty=Math.max(0,g.qty-k),g.value=Math.max(0,g.value-z),g.qty<=J&&(g.qty=0,g.value=0),u.push({docId:p.id,docNo:p.docNo,docType:"PX",subType:"PX_OUT",typeLabel:w.manualPrice?"Xuất kho (ĐG tay)":"Xuất kho",docDate:p.docDate,warehouseId:m,productId:w.productId,partnerOrDesc:I,inQty:0,inPrice:0,inAmount:0,outQty:k,outPrice:H,outAmount:Q,costAmount:z,isInternalTransfer:!1,balanceQty:g.qty,balanceValue:g.value,note:w.note||p.note||""})}}else if(p.type==="CK"){const s=r[p.fromWarehouseId],I=r[p.toWarehouseId],$=s?s.name:p.fromWarehouseId,w=I?I.name:p.toWarehouseId;for(let k=0;k<v.length;k++){const m=v[k],g=Number(m.qty)||0;if(g<=0)continue;const S=wt(c,p.fromWarehouseId,m.productId),H=S.qty>J?S.value/S.qty:Number(m.unitPrice)||0;S.qty-g<-J&&d(p.fromWarehouseId,m.productId,S.qty-g,p);let Q;Math.abs(S.qty-g)<=J||S.qty<=g?Q=S.value:Q=Math.min(S.value,Math.round(g*H));const z=g>0?Math.round(Q/g):Math.round(H);S.qty=Math.max(0,S.qty-g),S.value=Math.max(0,S.value-Q),S.qty<=J&&(S.qty=0,S.value=0),u.push({docId:p.id,docNo:p.docNo,docType:"CK",subType:"CK_OUT",typeLabel:"Chuyển kho đi",docDate:p.docDate,warehouseId:p.fromWarehouseId,productId:m.productId,partnerOrDesc:`Chuyển tới ${w}`,inQty:0,inPrice:0,inAmount:0,outQty:g,outPrice:z,outAmount:Q,costAmount:Q,isInternalTransfer:!0,balanceQty:S.qty,balanceValue:S.value,note:m.note||p.note||""});const P=wt(c,p.toWarehouseId,m.productId);P.qty+=g,P.value+=Q,u.push({docId:p.id,docNo:p.docNo,docType:"CK",subType:"CK_IN",typeLabel:"Chuyển kho đến",docDate:p.docDate,warehouseId:p.toWarehouseId,productId:m.productId,partnerOrDesc:`Nhận từ ${$}`,inQty:g,inPrice:z,inAmount:Q,outQty:0,outPrice:0,outAmount:0,costAmount:0,isInternalTransfer:!0,balanceQty:P.qty,balanceValue:P.value,note:m.note||p.note||""})}}else if(p.type==="KK"){const s=p.adjustmentDocNo?` (${p.adjustmentDocNo})`:"";for(let I=0;I<v.length;I++){const $=v[I],w=Number($.diffQty)||0;if(Math.abs(w)<=J)continue;const k=p.warehouseId,m=wt(c,k,$.productId),g=n[$.productId];if(w>0){const S=m.qty>J?m.value/m.qty:Number($.unitPrice)||(g?Number(g.refImportPrice):0)||0,H=Math.round(Number($.unitPrice)>0?Number($.unitPrice):S),Q=Math.round(w*H);m.qty+=w,m.value+=Q,u.push({docId:p.id,docNo:p.docNo,docType:"KK",subType:"KK_IN",typeLabel:"Điều chỉnh tăng (KK)",docDate:p.docDate,warehouseId:k,productId:$.productId,partnerOrDesc:`Kiểm kê thừa${s}`,inQty:w,inPrice:H,inAmount:Q,outQty:0,outPrice:0,outAmount:0,costAmount:0,isInternalTransfer:!1,balanceQty:m.qty,balanceValue:m.value,note:$.note||p.note||""})}else{const S=Math.abs(w),H=m.qty>J?m.value/m.qty:Number($.unitPrice)||0;m.qty-S<-J&&d(k,$.productId,m.qty-S,p);let Q;Math.abs(m.qty-S)<=J||m.qty<=S?Q=m.value:Q=Math.min(m.value,Math.round(S*H));const z=S>0?Math.round(Q/S):Math.round(H);m.qty=Math.max(0,m.qty-S),m.value=Math.max(0,m.value-Q),m.qty<=J&&(m.qty=0,m.value=0),u.push({docId:p.id,docNo:p.docNo,docType:"KK",subType:"KK_OUT",typeLabel:"Điều chỉnh giảm (KK)",docDate:p.docDate,warehouseId:k,productId:$.productId,partnerOrDesc:`Kiểm kê thiếu${s}`,inQty:0,inPrice:0,inAmount:0,outQty:S,outPrice:z,outAmount:Q,costAmount:Q,isInternalTransfer:!1,balanceQty:m.qty,balanceValue:m.value,note:$.note||p.note||""})}}}}const f={},b={};return(e.products||[]).forEach(i=>{b[i.id]={qty:0,value:0,avgCost:0,byWarehouse:{}}}),Object.keys(c).forEach(i=>{const p=c[i],v=Math.round(p.qty*1e3)/1e3,s=Math.round(p.value),I=v>J?Math.round(s/v):0;f[i]={warehouseId:p.warehouseId,productId:p.productId,qty:v,value:s,avgCost:I,rawAvgCost:v>J?s/v:0},b[p.productId]||(b[p.productId]={qty:0,value:0,avgCost:0,byWarehouse:{}}),b[p.productId].qty=Math.round((b[p.productId].qty+v)*1e3)/1e3,b[p.productId].value+=s,b[p.productId].byWarehouse[p.warehouseId]=f[i]}),Object.keys(b).forEach(i=>{const p=b[i];p.avgCost=p.qty>J?Math.round(p.value/p.qty):0}),{balances:f,byProduct:b,events:u,negativeViolation:y}}function pt(e,t,o,a){const n=e&&e.balances?e:dt(e,a?{maxDate:a}:{});if(!t||t==="ALL"){const l=n.byProduct[o];return l?{qty:l.qty,value:l.value,avgCost:l.avgCost}:{qty:0,value:0,avgCost:0}}const r=n.balances[`${t}::${o}`];return r?{qty:r.qty,value:r.value,avgCost:r.avgCost}:{qty:0,value:0,avgCost:0}}function fn(e,t,o){const a={};(e.products||[]).forEach(d=>{a[d.id]=d});const n={};if((e.warehouses||[]).forEach(d=>{n[d.id]=d}),!t.docNo||!String(t.docNo).trim())return{ok:!1,error:"Số phiếu không được để trống."};const r=String(t.docNo).trim().toUpperCase(),l=(e.documents||[]).find(d=>d.id!==t.id&&d.status!=="CANCELLED"&&String(d.docNo||"").trim().toUpperCase()===r);if(o==="APPROVED"&&l)return{ok:!1,error:`Số phiếu "${t.docNo}" đã tồn tại. Vui lòng dùng số phiếu khác.`};if(!t.docDate)return{ok:!1,error:"Vui lòng chọn Ngày chứng từ."};const c=Array.isArray(t.lines)?t.lines:[];if(o==="APPROVED"&&c.length===0)return{ok:!1,error:"Phiếu chưa có dòng hàng hóa nào."};if(o==="APPROVED"){if(t.type==="DK"||t.type==="PN"){if(!t.warehouseId)return{ok:!1,error:"Vui lòng chọn Kho nhập."};for(let d=0;d<c.length;d++){const f=c[d];if(!f.productId)return{ok:!1,error:`Dòng ${d+1}: Chưa chọn Mã hàng.`};if(!(Number(f.qty)>0))return{ok:!1,error:`Dòng ${d+1}: Số lượng nhập phải > 0.`};if(Number(f.unitPrice)<0)return{ok:!1,error:`Dòng ${d+1}: Đơn giá nhập không được âm.`};if(!(f.warehouseId||t.warehouseId))return{ok:!1,error:`Dòng ${d+1}: Thiếu thông tin Kho nhập.`}}}else if(t.type==="PX"){if(!t.warehouseId)return{ok:!1,error:"Vui lòng chọn Kho xuất."};const d={};for(let v=0;v<c.length;v++){const s=c[v];if(!s.productId)return{ok:!1,error:`Dòng ${v+1}: Chưa chọn Mã hàng.`};const I=Number(s.qty)||0;if(!(I>0))return{ok:!1,error:`Dòng ${v+1}: Số lượng xuất phải > 0.`};if(Number(s.unitPrice)<0)return{ok:!1,error:`Dòng ${v+1}: Giá xuất không được âm.`};d[s.productId]=(d[s.productId]||0)+I}const f=dt(e),b=dt(e,{maxDate:t.docDate}),i=(n[t.warehouseId]||{}).name||t.warehouseId,p=Object.keys(d);for(let v=0;v<p.length;v++){const s=p[v],I=a[s]||{},$=d[s],w=pt(f,t.warehouseId,s).qty,k=pt(b,t.warehouseId,s).qty;if($-w>J)return{ok:!1,error:`Không đủ tồn kho hiện tại cho [${I.sku||s} - ${I.name||""}] tại ${i}: cần xuất ${h.formatQty($)}, tồn hiện có ${h.formatQty(w)}.`};if($-k>J)return{ok:!1,error:`Tại ngày ${h.formatDateVN(t.docDate)}, tồn kho của [${I.sku||s}] tại ${i} chỉ có ${h.formatQty(k)} (không đủ xuất ${h.formatQty($)}).`}}}else if(t.type==="CK"){if(!t.fromWarehouseId||!t.toWarehouseId)return{ok:!1,error:"Vui lòng chọn đầy đủ Kho xuất và Kho nhận."};if(t.fromWarehouseId===t.toWarehouseId)return{ok:!1,error:"Kho xuất và Kho nhận phải khác nhau khi chuyển kho nội bộ."};const d={};for(let p=0;p<c.length;p++){const v=c[p];if(!v.productId)return{ok:!1,error:`Dòng ${p+1}: Chưa chọn Mã hàng.`};const s=Number(v.qty)||0;if(!(s>0))return{ok:!1,error:`Dòng ${p+1}: Số lượng chuyển phải > 0.`};d[v.productId]=(d[v.productId]||0)+s}const f=dt(e),b=(n[t.fromWarehouseId]||{}).name||t.fromWarehouseId,i=Object.keys(d);for(let p=0;p<i.length;p++){const v=i[p],s=a[v]||{},I=d[v],$=pt(f,t.fromWarehouseId,v).qty;if(I-$>J)return{ok:!1,error:`Không đủ tồn để chuyển kho [${s.sku||v}] tại ${b}: cần chuyển ${h.formatQty(I)}, tồn hiện có ${h.formatQty($)}.`}}}else if(t.type==="KK"){if(!t.warehouseId)return{ok:!1,error:"Vui lòng chọn Kho kiểm kê."};for(let d=0;d<c.length;d++){const f=c[d];if(!f.productId)return{ok:!1,error:`Dòng ${d+1}: Chưa chọn Mã hàng.`};if(Number(f.actualQty)<0||Number.isNaN(Number(f.actualQty)))return{ok:!1,error:`Dòng ${d+1}: SL thực đếm không được âm.`}}}}const u=(e.documents||[]).filter(d=>d.id!==t.id);u.push({...t,status:o});const y=dt({...e,documents:u});if(y.negativeViolation){const d=y.negativeViolation;return o==="CANCELLED"?{ok:!1,error:`Không thể hủy phiếu [${t.docNo}] vì hàng [${d.sku} - ${d.productName}] tại ${d.warehouseName} đã được xuất/điều chuyển ở phiếu [${d.docNo}] (${h.formatDateVN(d.docDate)}), nếu hủy sẽ bị âm ${h.formatQty(d.balanceQty)}.`}:{ok:!1,error:`Nghiệp vụ làm âm tồn kho [${d.sku} - ${d.productName}] tại ${d.warehouseName} (tồn ${h.formatQty(d.balanceQty)}) ở phiếu [${d.docNo}] ngày ${h.formatDateVN(d.docDate)}.`}}return{ok:!0,simulatedLedger:y}}function gn(e,t){const o=dt(e,{maxDate:t.docDate}),a=JSON.parse(JSON.stringify(t));if(a.status="APPROVED",a.approvedAt=new Date().toISOString(),a.type==="PX"){const n={};a.lines=(a.lines||[]).map(r=>{const l=pt(o,a.warehouseId,r.productId),c=n[r.productId]||0,y=Math.max(0,l.qty-c)>J?l.avgCost:0;n[r.productId]=c+(Number(r.qty)||0);const d=r.manualPrice?Number(r.unitPrice)||0:y,f=Number(r.qty)||0;return{...r,qty:f,unitPrice:d,costBasisPrice:y,total:Math.round(f*d)}})}else if(a.type==="CK")a.lines=(a.lines||[]).map(n=>{const r=pt(o,a.fromWarehouseId,n.productId),l=Number(n.qty)||0,c=r.avgCost||Number(n.unitPrice)||0;return{...n,qty:l,unitPrice:c,total:Math.round(l*c)}});else if(a.type==="KK"){a.adjustmentDocNo||(a.adjustmentDocNo=h.generateDocNo("DC",a.docDate,(e.documents||[]).map(r=>({docNo:r.adjustmentDocNo||""}))));const n={};(e.products||[]).forEach(r=>{n[r.id]=r}),a.lines=(a.lines||[]).map(r=>{const l=pt(o,a.warehouseId,r.productId),c=l.qty,u=Number(r.actualQty)||0,y=Math.round((u-c)*1e3)/1e3,d=n[r.productId],f=l.avgCost>0?l.avgCost:Number(r.unitPrice)||(d?Number(d.refImportPrice):0)||0;return{...r,systemQty:c,actualQty:u,diffQty:y,unitPrice:f,diffValue:Math.round(y*f)}})}else(a.type==="DK"||a.type==="PN")&&(a.lines=(a.lines||[]).map(n=>{const r=Number(n.qty)||0,l=Number(n.unitPrice)||0;return{...n,qty:r,unitPrice:l,total:Math.round(r*l),warehouseId:n.warehouseId||a.warehouseId}}));return a}function jt(e){const t=e!==void 0&&e!==""?Math.max(0,Number(e)||0):3;if(t<=0)return{minStock:0,warningStock:0,criticalStock:0};if(t<=3){const n=Math.max(0,t-1),r=Math.max(0,t-2);return{minStock:t,warningStock:n,criticalStock:r}}const o=Math.max(2,Math.floor(t*.4)),a=Math.max(1,Math.floor(t*.2));return{minStock:t,warningStock:o,criticalStock:a}}function yn(e,t,o){const a=!!(e&&e.customThreshold),n=o&&o.defaultMinStock!==void 0&&o.defaultMinStock!=="",r=a?e.minStock!==void 0&&e.minStock!==""?Number(e.minStock):3:n?Number(o.defaultMinStock):e&&e.minStock!==void 0&&e.minStock!==""?Number(e.minStock):3,l=jt(r),c=a&&e.warningStock!==void 0&&e.warningStock!==""?Number(e.warningStock):l.warningStock,u=a&&e.criticalStock!==void 0&&e.criticalStock!==""?Number(e.criticalStock):l.criticalStock,y=Number(t)||0;return r<=0&&y>=0?{code:"SAFE",label:"An toàn",badgeClass:"badge-success",rowClass:"",needsPurchase:!1,priority:4,suggestedOrderQty:0}:y<=u?{code:"CRITICAL",label:"Cần nhập",badgeClass:"badge-danger",rowClass:"row-danger",needsPurchase:!0,priority:1,suggestedOrderQty:Math.max(1,Math.ceil(r-y))}:y<=c?{code:"LOW",label:"Sắp hết",badgeClass:"badge-warning",rowClass:"row-warning",needsPurchase:!0,priority:2,suggestedOrderQty:Math.max(1,Math.ceil(r-y))}:y<r?{code:"WATCH",label:"Dưới tối thiểu",badgeClass:"badge-info",rowClass:"",needsPurchase:!0,priority:3,suggestedOrderQty:Math.max(1,Math.ceil(r-y))}:{code:"SAFE",label:"An toàn",badgeClass:"badge-success",rowClass:"",needsPurchase:!1,priority:4,suggestedOrderQty:0}}function bn(e,t={}){const o=t.fromDate||h.firstDayOfMonthISO(),a=t.toDate||h.todayISO(),n=t.warehouseId||"ALL",r=t.includeTransfers!==!1,l=h.normalizeText(t.search||""),u=dt(e,{maxDate:a}).events,y={};(e.products||[]).forEach(b=>{y[b.id]={product:b,openQty:0,openValue:0,inQty:0,inValue:0,outQty:0,outValue:0,outCostValue:0,closeQty:0,closeValue:0}});for(let b=0;b<u.length;b++){const i=u[b];if(n!=="ALL"&&i.warehouseId!==n||n==="ALL"&&i.isInternalTransfer&&!r)continue;const p=y[i.productId];p&&(i.isOpening||i.docDate<o?(p.openQty+=i.inQty-i.outQty,p.openValue+=i.inAmount-i.costAmount):i.docDate<=a&&(p.inQty+=i.inQty,p.inValue+=i.inAmount,p.outQty+=i.outQty,p.outValue+=i.outAmount,p.outCostValue+=i.costAmount))}const d=[],f={openQty:0,openValue:0,inQty:0,inValue:0,outQty:0,outValue:0,closeQty:0,closeValue:0};return(e.products||[]).forEach(b=>{const i=y[b.id];if(l&&!h.normalizeText(`${b.sku} ${b.name} ${b.altName||""} ${b.locationShelf||""} ${b.locationBox||""} ${b.locationNote||""}`).includes(l))return;const p=Math.round(i.openQty*1e3)/1e3,v=Math.max(0,Math.round(i.openValue)),s=p>J?Math.round(v/p):0,I=Math.round(i.inQty*1e3)/1e3,$=Math.round(i.inValue),w=I>J?Math.round($/I):0,k=Math.round(i.outQty*1e3)/1e3,m=Math.round(i.outValue),g=k>J?Math.round(m/k):0,S=Math.round((p+I-k)*1e3)/1e3,H=S<=J?0:Math.max(0,Math.round(v+$-i.outCostValue)),Q=S>J?Math.round(H/S):0;d.push({product:b,openQty:p,openPrice:s,openValue:v,inQty:I,inPrice:w,inValue:$,outQty:k,outPrice:g,outValue:m,closeQty:S,closePrice:Q,closeValue:H}),f.openQty=Math.round((f.openQty+p)*1e3)/1e3,f.openValue+=v,f.inQty=Math.round((f.inQty+I)*1e3)/1e3,f.inValue+=$,f.outQty=Math.round((f.outQty+k)*1e3)/1e3,f.outValue+=m,f.closeQty=Math.round((f.closeQty+S)*1e3)/1e3,f.closeValue+=H}),{fromDate:o,toDate:a,warehouseId:n,rows:d,totals:f}}function vn(e,t,o={}){const a=o.warehouseId||"ALL",n=o.fromDate||"1900-01-01",r=o.toDate||"2999-12-31",l=(e.products||[]).find(m=>m.id===t)||null,c={};(e.warehouses||[]).forEach(m=>{c[m.id]=m});const y=dt(e,{maxDate:r}).events.filter(m=>!(m.productId!==t||a!=="ALL"&&m.warehouseId!==a));let d=0,f=0,b=0,i=0,p=0,v=0,s=0,I=0;const $=[];for(let m=0;m<y.length;m++){const g=y[m];g.isOpening||g.docDate<n?(d+=g.inQty-g.outQty,f+=g.inAmount-g.costAmount,s=d,I=f):g.docDate<=r&&(s=Math.round((s+g.inQty-g.outQty)*1e3)/1e3,I=s<=J?0:Math.max(0,Math.round(I+g.inAmount-g.costAmount)),b=Math.round((b+g.inQty)*1e3)/1e3,i+=g.inAmount,p=Math.round((p+g.outQty)*1e3)/1e3,v+=g.outAmount,$.push({docId:g.docId,docNo:g.docNo,docType:g.docType,subType:g.subType,typeLabel:g.typeLabel,docDate:g.docDate,warehouseId:g.warehouseId,warehouseName:(c[g.warehouseId]||{}).name||g.warehouseId,partnerOrDesc:g.partnerOrDesc,inQty:g.inQty,inPrice:g.inPrice,inAmount:g.inAmount,outQty:g.outQty,outPrice:g.outPrice,outAmount:g.outAmount,runningQty:s,runningValue:I,runningAvgCost:s>J?Math.round(I/s):0,note:g.note}))}d=Math.round(d*1e3)/1e3,f=Math.max(0,Math.round(f));const w=Math.round(s*1e3)/1e3,k=Math.max(0,Math.round(I));return{product:l,warehouseId:a,fromDate:n,toDate:r,openingQty:d,openingValue:f,openingAvgCost:d>J?Math.round(f/d):0,movements:$,totalInQty:b,totalInValue:i,totalOutQty:p,totalOutValue:v,closingQty:w,closingValue:k,closingAvgCost:w>J?Math.round(k/w):0}}const G={sortApprovedDocs:Ne,replayLedger:dt,getStockInfo:pt,validateDocumentMutation:fn,prepareDocBeforeApprove:gn,defaultThresholdsForMin:jt,evaluateAlertStatus:yn,computeNXTReport:bn,computeStockCard:vn},$n="KhoERP_Vietnamese_DB",wn=1,bt="app_state",Ie="main_state",Te="kho_erp_state_backup_v1",Me=2;function zt(){return typeof fetch=="function"&&typeof window<"u"&&window.location&&(window.location.protocol==="http:"||window.location.protocol==="https:")}function Pe(){return new Promise((e,t)=>{if(typeof indexedDB>"u"){t(new Error("IndexedDB không khả dụng"));return}const o=indexedDB.open($n,wn);o.onupgradeneeded=a=>{const n=a.target.result;n.objectStoreNames.contains(bt)||n.createObjectStore(bt)},o.onsuccess=a=>e(a.target.result),o.onerror=a=>t(a.target.error||new Error("Lỗi IndexedDB"))})}function kn(){return Pe().then(e=>new Promise((t,o)=>{const n=e.transaction(bt,"readonly").objectStore(bt).get(Ie);n.onsuccess=()=>{e.close(),t(n.result||null)},n.onerror=()=>{e.close(),o(n.error)}}))}function Kt(e){return Pe().then(t=>new Promise((o,a)=>{const r=t.transaction(bt,"readwrite").objectStore(bt).put(e,Ie);r.onsuccess=()=>{t.close(),o(!0)},r.onerror=()=>{t.close(),a(r.error)}}))}function Sn(){try{if(typeof localStorage>"u")return null;const e=localStorage.getItem(Te);return e?JSON.parse(e):null}catch{return null}}function Ht(e){try{return typeof localStorage>"u"?!1:(localStorage.setItem(Te,JSON.stringify(e)),!0)}catch{return!1}}async function xn(){const e=await fetch("/api/state",{cache:"no-store"});if(!e.ok)throw new Error(`HTTP ${e.status}`);return e.json()}async function Ae(e,t){const o=t?{...e,preBackupPrefix:t}:e,a=await fetch("/api/state",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(o)});if(!a.ok)throw new Error(`HTTP ${a.status}`);return a.json()}function rt(e){const t=e&&typeof e=="object"?e:{},o=Number(t.schemaVersion||1);let a=Array.isArray(t.products)?t.products:[];return o<2&&t.schemaVersion!==void 0&&(a=a.map(n=>Number(n.minStock)===5&&Number(n.warningStock)===2&&Number(n.criticalStock)===1?{...n,minStock:3,warningStock:2,criticalStock:1}:n)),a=a.map(n=>({altName:"",...n||{},altName:String(n&&n.altName||"")})),{schemaVersion:Me,updatedAt:t.updatedAt||new Date().toISOString(),settings:{companyName:"",companyAddress:"",companyPhone:"",companyTaxCode:"",currentOperator:"Thủ kho",paperSize:"A4",defaultMinStock:3,...t.settings||{}},warehouses:Array.isArray(t.warehouses)?t.warehouses:[],products:a,partners:Array.isArray(t.partners)?t.partners:[],documents:Array.isArray(t.documents)?t.documents:[],auditLogs:Array.isArray(t.auditLogs)?t.auditLogs:[]}}async function ge(){let e=null;try{e=await kn()}catch{e=null}const t=Sn();if(e&&typeof e=="object"){const o=rt(e),a=t&&typeof t=="object"?rt(t):null,n=!!(a&&String(a.updatedAt||"")>String(o.updatedAt||""));return{data:n?a:o,source:n?"localStorage":"IndexedDB"}}return t&&typeof t=="object"?{data:rt(t),source:"localStorage"}:null}async function Nn(e){if(zt())try{const a=await xn();if(a&&a.initialized&&a.state){const l=rt(a.state);Ht(l);try{await Kt(l)}catch{}return{state:l,source:"SQLite"}}const n=await ge();if(n&&n.data)return await Ae(n.data),{state:n.data,source:"SQLite"};const r=rt(e?e():{});return await Qt(r),{state:r,source:"SQLite"}}catch{}const t=await ge();if(t&&t.data){Ht(t.data);try{await Kt(t.data)}catch{}return{state:t.data,source:t.source}}const o=rt(e?e():{});return await Qt(o),{state:o,source:"IndexedDB"}}let ye=Promise.resolve();function Qt(e,t){const o=rt(e);o.updatedAt=new Date().toISOString();const a=Ht(o),n=async()=>{let l=!1;try{l=await Kt(o)}catch{l=!1}let c=!1;if(zt())try{await Ae(o,t&&t.preBackupPrefix),c=!0}catch{c=!1}return{serverOk:c,idbOk:l,lsOk:a,updatedAt:o.updatedAt}},r=ye.then(n,n);return ye=r.then(()=>{},()=>{}),r}function In(e){return{app:"KHO_ERP_PRO",schemaVersion:Me,exportedAt:new Date().toISOString(),data:rt(e)}}function Tn(e){let t;try{t=JSON.parse(e)}catch{throw new Error("File JSON không hợp lệ hoặc bị lỗi cú pháp.")}const o=t&&t.data?t.data:t;if(!o||!Array.isArray(o.warehouses)||!Array.isArray(o.products)||!Array.isArray(o.documents))throw new Error("Cấu trúc file sao lưu không đúng định dạng hệ thống Quản lý Kho.");return{state:rt(o),exportedAt:t&&t.exportedAt||o.updatedAt||""}}const Mn=zt,mt={normalizeState:rt,loadState:Nn,saveState:Qt,buildBackupPayload:In,parseBackupPayload:Tn,isServerMode:Mn};function be(e){if(typeof TextEncoder<"u")return new TextEncoder().encode(e);const t=[];for(let o=0;o<e.length;o++){let a=e.charCodeAt(o);if(a>=55296&&a<=56319&&o+1<e.length){const n=e.charCodeAt(o+1);n>=56320&&n<=57343&&(a=65536+(a-55296<<10)+(n-56320),o++)}a<128?t.push(a):a<2048?t.push(192|a>>6,128|a&63):a<65536?t.push(224|a>>12,128|a>>6&63,128|a&63):t.push(240|a>>18,128|a>>12&63,128|a>>6&63,128|a&63)}return new Uint8Array(t)}function kt(e){if(typeof TextDecoder<"u")return new TextDecoder("utf-8").decode(e);let t="",o=0;for(;o<e.length;){const a=e[o++];if(a<128)t+=String.fromCharCode(a);else if((a&224)===192){const n=e[o++]&63;t+=String.fromCharCode((a&31)<<6|n)}else if((a&240)===224){const n=e[o++]&63,r=e[o++]&63;t+=String.fromCharCode((a&15)<<12|n<<6|r)}else{const n=e[o++]&63,r=e[o++]&63,l=e[o++]&63,c=((a&7)<<18|n<<12|r<<6|l)-65536;t+=String.fromCharCode(55296+(c>>10),56320+(c&1023))}}return t}const Pn=(()=>{const e=new Uint32Array(256);for(let t=0;t<256;t++){let o=t;for(let a=0;a<8;a++)o=o&1?3988292384^o>>>1:o>>>1;e[t]=o>>>0}return e})();function An(e){let t=4294967295;for(let o=0;o<e.length;o++)t=Pn[(t^e[o])&255]^t>>>8;return(t^4294967295)>>>0}function Bt(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;")}function _t(e){return String(e||"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(t,o)=>String.fromCharCode(parseInt(o,10))).replace(/&#x([0-9a-fA-F]+);/g,(t,o)=>String.fromCharCode(parseInt(o,16))).replace(/&amp;/g,"&")}function Vt(e){let t=e+1,o="";for(;t>0;){const a=(t-1)%26;o=String.fromCharCode(65+a)+o,t=Math.floor((t-1)/26)}return o}function Cn(e){let t=0;const o=e.toUpperCase();for(let a=0;a<o.length;a++)t=t*26+(o.charCodeAt(a)-64);return t-1}function Ln(e){const t=[],o=[];let a=0;for(let d=0;d<e.length;d++){const f=be(e[d].name),b=typeof e[d].content=="string"?be(e[d].content):e[d].content,i=An(b),p=b.length,v=new Uint8Array(30+f.length),s=new DataView(v.buffer);s.setUint32(0,67324752,!0),s.setUint16(4,20,!0),s.setUint16(6,2048,!0),s.setUint16(8,0,!0),s.setUint16(10,0,!0),s.setUint16(12,21537,!0),s.setUint32(14,i,!0),s.setUint32(18,p,!0),s.setUint32(22,p,!0),s.setUint16(26,f.length,!0),s.setUint16(28,0,!0),v.set(f,30),t.push(v,b);const I=new Uint8Array(46+f.length),$=new DataView(I.buffer);$.setUint32(0,33639248,!0),$.setUint16(4,20,!0),$.setUint16(6,20,!0),$.setUint16(8,2048,!0),$.setUint16(10,0,!0),$.setUint16(12,0,!0),$.setUint16(14,21537,!0),$.setUint32(16,i,!0),$.setUint32(20,p,!0),$.setUint32(24,p,!0),$.setUint16(28,f.length,!0),$.setUint16(30,0,!0),$.setUint16(32,0,!0),$.setUint16(34,0,!0),$.setUint16(36,0,!0),$.setUint32(38,0,!0),$.setUint32(42,a,!0),I.set(f,46),o.push(I),a+=v.length+b.length}let n=0;o.forEach(d=>{n+=d.length});const r=new Uint8Array(22),l=new DataView(r.buffer);l.setUint32(0,101010256,!0),l.setUint16(4,0,!0),l.setUint16(6,0,!0),l.setUint16(8,e.length,!0),l.setUint16(10,e.length,!0),l.setUint32(12,n,!0),l.setUint32(16,a,!0),l.setUint16(20,0,!0);const c=a+n+22,u=new Uint8Array(c);let y=0;return t.forEach(d=>{u.set(d,y),y+=d.length}),o.forEach(d=>{u.set(d,y),y+=d.length}),u.set(r,y),u}function qn(){return['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>','<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">','<numFmts count="2">','  <numFmt numFmtId="164" formatCode="#,##0"/>','  <numFmt numFmtId="165" formatCode="#,##0.###"/>',"</numFmts>",'<fonts count="5">','  <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>','  <font><b/><sz val="14"/><color rgb="FF0F172A"/><name val="Calibri"/></font>','  <font><i/><sz val="10"/><color rgb="FF475569"/><name val="Calibri"/></font>','  <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>','  <font><b/><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>',"</fonts>",'<fills count="6">','  <fill><patternFill patternType="none"/></fill>','  <fill><patternFill patternType="gray125"/></fill>','  <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/></patternFill></fill>','  <fill><patternFill patternType="solid"><fgColor rgb="FF2C5282"/></patternFill></fill>','  <fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/></patternFill></fill>','  <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>',"</fills>",'<borders count="3">',"  <border><left/><right/><top/><bottom/><diagonal/></border>","  <border>",'    <left style="thin"><color rgb="FFCBD5E1"/></left>','    <right style="thin"><color rgb="FFCBD5E1"/></right>','    <top style="thin"><color rgb="FFCBD5E1"/></top>','    <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>',"    <diagonal/>","  </border>","  <border>",'    <left style="thin"><color rgb="FF94A3B8"/></left>','    <right style="thin"><color rgb="FF94A3B8"/></right>','    <top style="medium"><color rgb="FF1E3A5F"/></top>','    <bottom style="double"><color rgb="FF1E3A5F"/></bottom>',"    <diagonal/>","  </border>","</borders>",'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>','<cellXfs count="13">','  <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>','  <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>','  <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>','  <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>','  <xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>','  <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>','  <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>','  <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>','  <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>','  <xf numFmtId="0" fontId="4" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>','  <xf numFmtId="165" fontId="4" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>','  <xf numFmtId="164" fontId="4" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>','  <xf numFmtId="164" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>',"</cellXfs>",'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',"</styleSheet>"].join(`
`)}function W(e,t,o=0,a){if(a){const n=typeof t=="number"&&Number.isFinite(t)?`<v>${t}</v>`:"";return`<c r="${e}" s="${o}"><f>${Bt(a)}</f>${n}</c>`}return typeof t=="number"&&Number.isFinite(t)?`<c r="${e}" s="${o}"><v>${t}</v></c>`:`<c r="${e}" t="inlineStr" s="${o}"><is><t xml:space="preserve">${Bt(t)}</t></is></c>`}function Ce(e,t){const o=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">','  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>','  <Default Extension="xml" ContentType="application/xml"/>','  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>','  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>','  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',"</Types>"].join(`
`),a=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">','  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',"</Relationships>"].join(`
`),n=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>','<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',"  <sheets>",`    <sheet name="${Bt(e.slice(0,31))}" sheetId="1" r:id="rId1"/>`,"  </sheets>","</workbook>"].join(`
`),r=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">','  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>','  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',"</Relationships>"].join(`
`);return Ln([{name:"[Content_Types].xml",content:o},{name:"_rels/.rels",content:a},{name:"xl/workbook.xml",content:n},{name:"xl/_rels/workbook.xml.rels",content:r},{name:"xl/styles.xml",content:qn()},{name:"xl/worksheets/sheet1.xml",content:t}])}function Le(e,t={}){const o=e.rows||[],a=e.totals||{},r=[7,16,32,26,10,12,15,12,15,12,15,12,15,20].map((w,k)=>`<col min="${k+1}" max="${k+1}" width="${w}" customWidth="1"/>`).join(""),l=[];l.push(`<row r="1" ht="22" customHeight="1">${W("A1",t.companyName||"HỆ THỐNG QUẢN LÝ KHO",2)}</row>`),l.push(`<row r="2" ht="28" customHeight="1">${W("A2","BÁO CÁO TỔNG HỢP NHẬP - XUẤT - TỒN KHO",1)}</row>`);const c=`Kỳ báo cáo: Từ ${h.formatDateVN(e.fromDate)} đến ${h.formatDateVN(e.toDate)}  |  Kho: ${t.warehouseName||"Tất cả các kho"}`;l.push(`<row r="3" ht="20" customHeight="1">${W("A3",c,2)}</row>`);const u=[W("A5","STT",3),W("B5","Mã hàng",3),W("C5","Tên kỹ thuật",3),W("D5","Tên truyền thống",3),W("E5","ĐVT",3),W("F5","Tồn đầu",3),W("G5","",3),W("H5","Nhập",3),W("I5","",3),W("J5","Xuất",3),W("K5","",3),W("L5","Tồn cuối",3),W("M5","",3),W("N5","",3)];l.push(`<row r="5" ht="24" customHeight="1">${u.join("")}</row>`);const d=["","","","","","SL","Đơn giá","SL","Đơn giá","SL","Đơn giá","SL","Đơn giá","Thành tiền"].map((w,k)=>W(`${Vt(k)}6`,w,k<5?3:4));l.push(`<row r="6" ht="24" customHeight="1">${d.join("")}</row>`);const f=7;for(let w=0;w<o.length;w++){const k=o[w],m=f+w,g=[W(`A${m}`,w+1,6),W(`B${m}`,k.product.sku,5),W(`C${m}`,k.product.name,5),W(`D${m}`,k.product.altName||"",5),W(`E${m}`,k.product.unit,6),W(`F${m}`,k.openQty,7),W(`G${m}`,k.openPrice,8),W(`H${m}`,k.inQty,7),W(`I${m}`,k.inPrice,8),W(`J${m}`,k.outQty,7),W(`K${m}`,k.outPrice,8),W(`L${m}`,k.closeQty,7,`F${m}+H${m}-J${m}`),W(`M${m}`,k.closePrice,8),W(`N${m}`,k.closeValue,12)];l.push(`<row r="${m}" ht="21" customHeight="1">${g.join("")}</row>`)}const b=f+o.length-1,i=f+o.length,p=w=>o.length>0?`SUM(${w}${f}:${w}${b})`:void 0,v=[W(`A${i}`,`TỔNG CỘNG (${o.length} mã hàng)`,9),W(`B${i}`,"",9),W(`C${i}`,"",9),W(`D${i}`,"",9),W(`E${i}`,"",9),W(`F${i}`,a.openQty||0,10,p("F")),W(`G${i}`,"—",9),W(`H${i}`,a.inQty||0,10,p("H")),W(`I${i}`,"—",9),W(`J${i}`,a.outQty||0,10,p("J")),W(`K${i}`,"—",9),W(`L${i}`,a.closeQty||0,10,p("L")),W(`M${i}`,"—",9),W(`N${i}`,a.closeValue||0,11,p("N"))];l.push(`<row r="${i}" ht="24" customHeight="1">${v.join("")}</row>`);const s=["A1:N1","A2:N2","A3:N3","A5:A6","B5:B6","C5:C6","D5:D6","E5:E6","F5:G5","H5:I5","J5:K5","L5:N5",`A${i}:E${i}`],I=s.map(w=>`<mergeCell ref="${w}"/>`).join(""),$=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">','  <sheetViews><sheetView workbookViewId="0"><pane ySplit="6" topLeftCell="A7" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>',`  <cols>${r}</cols>`,`  <sheetData>${l.join("")}</sheetData>`,`  <mergeCells count="${s.length}">${I}</mergeCells>`,'  <pageSetup orientation="landscape" paperSize="9"/>',"</worksheet>"].join(`
`);return Ce("Tong_Hop_NXT",$)}function Dn(e,t){const o=Le(e,t),a=new Blob([o],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),n=`Bao_Cao_NXT_${h.compactDate(e.fromDate)}_${h.compactDate(e.toDate)}.xlsx`;h.downloadBlob(a,n)}function qe(e){const t=e&&e[0]&&e[0].code||"KHO-CHINH",o=["Mã hàng","Tên kỹ thuật","Tên truyền thống","ĐVT","Mức tồn tối thiểu","Kho mặc định","Kệ hàng","Hộp/Ngăn","Mô tả vị trí","Giá nhập tham khảo","SL tồn đầu kỳ","Đơn giá tồn đầu kỳ"],a=[["P3175000030","Lọc nhiên liệu tinh DL08K","Lọc dầu tinh","Cái",3,t,"E2","","",185e3,10,185e3],["VT-BOMB-10","Phớt bơm nước công nghiệp 35mm","Phớt bơm","Bộ",3,t,"B1","Ngăn 03","",21e4,3,21e4]],r=[16,34,24,10,18,16,12,12,24,18,15,18].map((y,d)=>`<col min="${d+1}" max="${d+1}" width="${y}" customWidth="1"/>`).join(""),c=[`<row r="1" ht="26" customHeight="1">${o.map((y,d)=>W(`${Vt(d)}1`,y,3)).join("")}</row>`];a.forEach((y,d)=>{const f=d+2,b=y.map((i,p)=>{const s=typeof i=="number"?p===4||p===10?7:8:5;return W(`${Vt(p)}${f}`,i,s)}).join("");c.push(`<row r="${f}" ht="21" customHeight="1">${b}</row>`)});const u=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',`  <cols>${r}</cols>`,`  <sheetData>${c.join("")}</sheetData>`,"</worksheet>"].join(`
`);return Ce("Mau_Import_Hang_Hoa",u)}function En(e){const t=qe(e),o=new Blob([t],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});h.downloadBlob(o,"Mau_Nhap_Hang_Hoa_Ton_Dau_Ky.xlsx")}async function On(e){if(typeof DecompressionStream>"u")throw new Error("Trình duyệt không hỗ trợ giải nén .xlsx. Vui lòng dùng trình duyệt mới hơn hoặc nhập file .csv.");const t=new DecompressionStream("deflate-raw"),o=t.writable.getWriter();o.write(e),o.close();const a=[],n=t.readable.getReader();for(;;){const u=await n.read();if(u.done)break;a.push(u.value)}let r=0;a.forEach(u=>{r+=u.length});const l=new Uint8Array(r);let c=0;return a.forEach(u=>{l.set(u,c),c+=u.length}),l}async function Kn(e){const t=new Uint8Array(e),o=new DataView(t.buffer,t.byteOffset,t.byteLength);let a=-1;const n=Math.max(0,t.length-65557);for(let y=t.length-22;y>=n;y--)if(t[y]===80&&t[y+1]===75&&t[y+2]===5&&t[y+3]===6){a=y;break}if(a===-1)throw new Error("File không phải định dạng .xlsx hợp lệ.");const r=o.getUint16(a+10,!0),l=o.getUint32(a+16,!0),c={};let u=l;for(let y=0;y<r&&o.getUint32(u,!0)===33639248;y++){const f=o.getUint16(u+10,!0),b=o.getUint32(u+20,!0),i=o.getUint16(u+28,!0),p=o.getUint16(u+30,!0),v=o.getUint16(u+32,!0),s=o.getUint32(u+42,!0),I=kt(t.subarray(u+46,u+46+i));if(u+=46+i+p+v,I.endsWith("/")||o.getUint32(s,!0)!==67324752)continue;const w=o.getUint16(s+26,!0),k=o.getUint16(s+28,!0),m=s+30+w+k,g=t.subarray(m,m+b);f===0?c[I]=g:f===8&&(c[I]=await On(g))}return c}function St(e,t){const a=new RegExp(`(?:^|\\s)${t}\\s*=\\s*["']([^"']*)["']`).exec(e||"");return a?_t(a[1]):""}function De(e){const t=/<t\b(?:[^>"']|"[^"]*"|'[^']*')*(?:\/>|>([\s\S]*?)<\/t>)/g;let o,a="";for(;(o=t.exec(e))!==null;)o[1]!==void 0&&(a+=_t(o[1]));return a}function Hn(e){if(!e)return[];const t=[],o=/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g;let a;for(;(a=o.exec(e))!==null;)t.push(De(a[1]));return t}function Qn(e,t){const o=[],a=/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g;let n;for(;(n=a.exec(e))!==null;){const r=n[1],l=[],c=/<c\b((?:[^>"']|"[^"]*"|'[^']*')*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let u,y=0;for(;(u=c.exec(r))!==null;){const d=u[1]||"",f=u[2]||"",b=St(d,"r"),i=/^([A-Za-z]+)\d+$/.exec(b),p=i?Cn(i[1]):y;y=p+1;const v=St(d,"t");let s="";if(v==="inlineStr")s=De(f);else{const I=/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(f),$=I?_t(I[1]):"";if(v==="s"){const w=parseInt($,10);s=!Number.isNaN(w)&&t[w]!==void 0?t[w]:""}else v==="str"||v==="e"?s=$:v==="b"?s=$==="1"?"TRUE":"FALSE":s=$}for(;l.length<=p;)l.push("");l[p]=String(s).trim()}l.some(d=>d!=="")&&o.push(l)}return o}async function Ee(e){const t=await Kn(e);let o="xl/worksheets/sheet1.xml";if(t["xl/workbook.xml"]&&t["xl/_rels/workbook.xml.rels"]){const r=kt(t["xl/workbook.xml"]),l=kt(t["xl/_rels/workbook.xml.rels"]),c=/<sheet\b([^>]*?)\/?>/.exec(r);if(c){const u=St(c[1],"r:id");if(u){const y=/<Relationship\b([^>]*?)\/?>/g;let d;for(;(d=y.exec(l))!==null;)if(St(d[1],"Id")===u){let f=St(d[1],"Target").replace(/^\/+/,"");f.startsWith("xl/")||(f=`xl/${f}`),t[f]&&(o=f);break}}}}if(!t[o]){const r=Object.keys(t).find(l=>/^xl\/worksheets\/sheet\d+\.xml$/i.test(l));if(!r)throw new Error("Không tìm thấy trang tính dữ liệu trong file .xlsx.");o=r}const a=t["xl/sharedStrings.xml"]?Hn(kt(t["xl/sharedStrings.xml"])):[],n=kt(t[o]);return Qn(n,a)}async function Bn(e){const t=(e&&e.name?e.name:"").toLowerCase();if(t.endsWith(".csv")||t.endsWith(".txt")){const a=await e.text();return h.parseCSV(a)}const o=await e.arrayBuffer();return Ee(o)}function Vn(e,t,o){if(!e||e.length<2)throw new Error("File không có dữ liệu (cần ít nhất 1 dòng tiêu đề và 1 dòng hàng hóa).");const a=e[0].map(g=>h.normalizeText(g));function n(g){for(let S=0;S<a.length;S++)for(let H=0;H<g.length;H++)if(a[S].includes(g[H]))return S;return-1}const r=n(["ma hang","sku","mahang","ma vat tu","ma sp"]),l=n(["truyen thong","thuong goi","ten goi khac","ten goi","ten phu","ten cu"]);let c=n(["ten ky thuat","ten hang","ten vat tu","ten sp"]);if(c===-1){for(let g=0;g<a.length;g++)if(g!==l&&a[g].includes("ten")){c=g;break}}const u=n(["dvt","don vi tinh","don vi"]),y=n(["toi thieu","min","muc ton"]),d=n(["kho mac dinh","kho"]),f=n(["ke hang","ke"]),b=n(["hop/ngan","hop","ngan"]),i=n(["mo ta vi tri","vi tri"]),p=n(["gia nhap","gia tham khao","don gia nhap"]),v=n(["sl ton dau","ton dau ky","so luong ton dau","ton dau"]),s=n(["don gia ton dau","gia ton dau"]);if(r===-1||c===-1)throw new Error('Không tìm thấy cột bắt buộc "Mã hàng" và "Tên hàng" ở dòng đầu tiên.');const I={};(t||[]).forEach(g=>{I[String(g.sku||"").trim().toUpperCase()]=g});const $={};(o||[]).forEach(g=>{$[h.normalizeText(g.code)]=g,$[h.normalizeText(g.name)]=g});const w=o&&o[0]||null,k={},m=[];for(let g=1;g<e.length;g++){const S=e[g],H=String(S[r]||"").trim(),Q=String(S[c]||"").trim(),z=l>=0?String(S[l]||"").trim():"";if(!H&&!Q&&!z)continue;const P=H.toUpperCase(),x=u>=0&&S[u]?String(S[u]).trim():"Cái",T=y>=0&&S[y]!==""?Math.max(0,h.parseNumber(S[y],3)):3,O=jt(T),M=d>=0?h.normalizeText(S[d]):"",K=M&&$[M]||w,L=f>=0?String(S[f]||"").trim():"",F=b>=0?String(S[b]||"").trim():"",Y=i>=0?String(S[i]||"").trim():"",tt=p>=0?Math.max(0,Math.round(h.parseNumber(S[p],0))):0,et=v>=0?Math.max(0,h.parseNumber(S[v],0)):0,ht=s>=0&&S[s]!==""?Math.max(0,Math.round(h.parseNumber(S[s],tt))):tt,ot=[];H||ot.push("Thiếu Mã hàng"),!Q&&!z&&ot.push("Thiếu Tên hàng"),P&&k[P]&&ot.push("Trùng Mã hàng trong file"),P&&(k[P]=!0);const lt=I[P]||null;m.push({rowNum:g+1,sku:H,name:Q||z,altName:z,hasAltNameCol:l>=0,unit:x,minStock:O.minStock,warningStock:O.warningStock,criticalStock:O.criticalStock,defaultWarehouseId:K?K.id:"",warehouseName:K?K.name:"—",locationShelf:L,locationBox:F,locationNote:Y,refImportPrice:tt,openQty:et,openPrice:ht,existsInCatalog:!!lt,existingId:lt?lt.id:null,errors:ot})}return m}const Mt={buildNXTWorkbookBytes:Le,exportNXTToXlsx:Dn,buildImportTemplateBytes:qe,downloadImportTemplate:En,readSpreadsheetFile:Bn,parseXlsxBuffer:Ee,mapProductImportRows:Vn},Fn={dashboard:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',package:'<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',warehouse:'<path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/><rect x="6" y="10" width="12" height="12"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',arrowDownLeft:'<path d="M17 7 7 17"/><path d="M17 17H7V7"/>',arrowUpRight:'<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',repeat:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',clipboardCheck:'<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',barChart:'<path d="M3 3v18h18"/><rect width="4" height="7" x="7" y="10" rx="1"/><rect width="4" height="12" x="15" y="5" rx="1"/>',history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',settings:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',printer:'<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',lock:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',check:'<polyline points="20 6 9 17 4 12"/>',x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',edit:'<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',trash:'<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',menu:'<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',fileSpreadsheet:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>'};function Oe(e,t=16){const o=Fn[e]||"";return`<svg class="ico" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${o}</svg>`}function Ke(e=document){e.querySelectorAll("[data-ico]").forEach(t=>{const o=t.getAttribute("data-ico"),a=parseInt(t.getAttribute("data-size")||"16",10);t.innerHTML=Oe(o,a)})}const V={svg:Oe,hydrate:Ke};function Tt(e){return e==="APPROVED"?"Đã duyệt":e==="CANCELLED"?"Đã hủy":"Nháp (Chưa duyệt)"}function Wn(e,t,o){const a=h.escapeHTML,n=t&&t.settings||{},r={};(t.products||[]).forEach($=>{r[$.id]=$});const l={};(t.warehouses||[]).forEach($=>{l[$.id]=$});const c={};(t.partners||[]).forEach($=>{c[$.id]=$});const u=o==="A5"?"print-sheet print-a5":"print-sheet print-a4";let y="CHỨNG TỪ KHO",d="",f="",b=0,i=[];const p=String(e.docDate||h.todayISO()).split("-"),v=p.length===3?`Ngày ${p[2]} tháng ${p[1]} năm ${p[0]}`:h.formatDateVN(e.docDate);if(e.type==="PN"){y="PHIẾU NHẬP KHO";const $=c[e.supplierId]||{},w=l[e.warehouseId]||{};d=`
      <div class="print-meta-grid">
        <div><strong>Nhà cung cấp:</strong> ${a($.name||e.supplierName||"—")}</div>
        <div><strong>Kho nhập:</strong> ${a(w.name||e.warehouseName||"—")}</div>
        <div><strong>Địa chỉ / Liên hệ:</strong> ${a($.departmentOrAddress||"—")} ${$.phone?`(${a($.phone)})`:""}</div>
        <div><strong>Trạng thái:</strong> ${a(Tt(e.status))}</div>
        <div class="span-full"><strong>Diễn giải / Ghi chú:</strong> ${a(e.note||"—")}</div>
      </div>`,f=`
      <table class="print-table">
        <thead>
          <tr>
            <th style="width:32px">STT</th>
            <th>Mã hàng</th>
            <th>Tên hàng</th>
            <th>ĐVT</th>
            <th class="tr">SL</th>
            <th class="tr">Đơn giá</th>
            <th class="tr">Thành tiền</th>
            <th>Ghi chú</th>
            <th>Kho</th>
            <th>Vị trí (Kệ/Hộp)</th>
          </tr>
        </thead>
        <tbody>
          ${(e.lines||[]).map((m,g)=>{const S=r[m.productId]||{},H=l[m.warehouseId||e.warehouseId]||{},Q=Math.round((Number(m.qty)||0)*(Number(m.unitPrice)||0));b+=Q;const z=m.locationText||h.formatLocation(S),P=S.altName||m.altName;return`
        <tr>
          <td class="tc">${g+1}</td>
          <td><strong>${a(S.sku||m.sku||"")}</strong></td>
          <td>${a(S.name||m.name||"")}${P?`<div class="print-alt-name">(${a(P)})</div>`:""}</td>
          <td class="tc">${a(S.unit||m.unit||"")}</td>
          <td class="tr">${h.formatQty(m.qty)}</td>
          <td class="tr">${h.formatMoney(m.unitPrice)}</td>
          <td class="tr"><strong>${h.formatMoney(Q)}</strong></td>
          <td>${a(m.note||"")}</td>
          <td>${a(H.name||m.warehouseName||e.warehouseName||"")}</td>
          <td>${a(z)}</td>
        </tr>`}).join("")}
          <tr class="print-total-row">
            <td colspan="6" class="tr"><strong>Cộng thành tiền:</strong></td>
            <td class="tr"><strong>${h.formatMoney(b)}</strong></td>
            <td colspan="3"></td>
          </tr>
        </tbody>
      </table>`,i=["Người lập phiếu","Người giao hàng","Thủ kho","Kế toán / Phụ trách"]}else if(e.type==="PX"){y="PHIẾU XUẤT KHO";const $=c[e.receiverId]||{},w=l[e.warehouseId]||{};d=`
      <div class="print-meta-grid">
        <div><strong>Bộ phận / Người nhận:</strong> ${a($.name||e.receiverName||"—")}</div>
        <div><strong>Kho xuất:</strong> ${a(w.name||"—")}</div>
        <div><strong>Lý do xuất:</strong> ${a(e.reason||"—")}</div>
        <div><strong>Trạng thái:</strong> ${a(Tt(e.status))}</div>
        <div class="span-full"><strong>Ghi chú:</strong> ${a(e.note||"—")}</div>
      </div>`,f=`
      <table class="print-table">
        <thead>
          <tr>
            <th style="width:36px">STT</th>
            <th>Mã hàng</th>
            <th>Tên hàng</th>
            <th>ĐVT</th>
            <th class="tr">SL</th>
            <th class="tr">Đơn giá</th>
            <th class="tr">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${(e.lines||[]).map((m,g)=>{const S=r[m.productId]||{},H=Math.round((Number(m.qty)||0)*(Number(m.unitPrice)||0));return b+=H,`
        <tr>
          <td class="tc">${g+1}</td>
          <td><strong>${a(S.sku||"")}</strong></td>
          <td>${a(S.name||"")}${S.altName?`<div class="print-alt-name">(${a(S.altName)})</div>`:""}</td>
          <td class="tc">${a(S.unit||"")}</td>
          <td class="tr">${h.formatQty(m.qty)}</td>
          <td class="tr">${h.formatMoney(m.unitPrice)}</td>
          <td class="tr"><strong>${h.formatMoney(H)}</strong></td>
        </tr>`}).join("")}
          <tr class="print-total-row">
            <td colspan="6" class="tr"><strong>Cộng thành tiền:</strong></td>
            <td class="tr"><strong>${h.formatMoney(b)}</strong></td>
          </tr>
        </tbody>
      </table>`,i=["Người lập phiếu","Người nhận hàng","Thủ kho","Kế toán / Phụ trách"]}else if(e.type==="CK"){y="PHIẾU CHUYỂN KHO NỘI BỘ";const $=l[e.fromWarehouseId]||{},w=l[e.toWarehouseId]||{};d=`
      <div class="print-meta-grid">
        <div><strong>Kho xuất chuyển đi:</strong> ${a($.name||"—")}</div>
        <div><strong>Kho nhận chuyển đến:</strong> ${a(w.name||"—")}</div>
        <div><strong>Trạng thái:</strong> ${a(Tt(e.status))}</div>
        <div><strong>Ghi chú:</strong> ${a(e.note||"—")}</div>
      </div>`,f=`
      <table class="print-table">
        <thead>
          <tr>
            <th style="width:36px">STT</th>
            <th>Mã hàng</th>
            <th>Tên hàng</th>
            <th>ĐVT</th>
            <th class="tr">SL chuyển</th>
            <th class="tr">Đơn giá BQGQ</th>
            <th class="tr">Thành tiền</th>
            <th>Ghi chú</th>
          </tr>
        </thead>
        <tbody>
          ${(e.lines||[]).map((m,g)=>{const S=r[m.productId]||{},H=Math.round((Number(m.qty)||0)*(Number(m.unitPrice)||0));return b+=H,`
        <tr>
          <td class="tc">${g+1}</td>
          <td><strong>${a(S.sku||"")}</strong></td>
          <td>${a(S.name||"")}${S.altName?`<div class="print-alt-name">(${a(S.altName)})</div>`:""}</td>
          <td class="tc">${a(S.unit||"")}</td>
          <td class="tr">${h.formatQty(m.qty)}</td>
          <td class="tr">${h.formatMoney(m.unitPrice)}</td>
          <td class="tr"><strong>${h.formatMoney(H)}</strong></td>
          <td>${a(m.note||"")}</td>
        </tr>`}).join("")}
          <tr class="print-total-row">
            <td colspan="6" class="tr"><strong>Cộng giá trị luân chuyển:</strong></td>
            <td class="tr"><strong>${h.formatMoney(b)}</strong></td>
            <td></td>
          </tr>
        </tbody>
      </table>`,i=["Người lập phiếu","Thủ kho xuất","Thủ kho nhận","Phụ trách kho"]}else if(e.type==="KK"){y="BIÊN BẢN KIỂM KÊ & ĐIỀU CHỈNH KHO";const $=l[e.warehouseId]||{};d=`
      <div class="print-meta-grid">
        <div><strong>Kho kiểm kê:</strong> ${a($.name||"—")}</div>
        <div><strong>Số phiếu điều chỉnh:</strong> ${a(e.adjustmentDocNo||"Chưa sinh")}</div>
        <div><strong>Người kiểm kê:</strong> ${a(e.auditor||e.createdBy||"—")}</div>
        <div><strong>Trạng thái:</strong> ${a(Tt(e.status))}</div>
        <div class="span-full"><strong>Ghi chú:</strong> ${a(e.note||"—")}</div>
      </div>`,f=`
      <table class="print-table">
        <thead>
          <tr>
            <th style="width:32px">STT</th>
            <th>Mã hàng</th>
            <th>Tên hàng</th>
            <th>ĐVT</th>
            <th class="tr">Tồn sổ sách</th>
            <th class="tr">SL thực đếm</th>
            <th class="tr">Chênh lệch</th>
            <th class="tr">Đơn giá</th>
            <th class="tr">Giá trị lệch</th>
          </tr>
        </thead>
        <tbody>${(e.lines||[]).map((k,m)=>{const g=r[k.productId]||{},S=Number(k.diffQty)||0,H=Math.round(S*(Number(k.unitPrice)||0));return b+=H,`
        <tr>
          <td class="tc">${m+1}</td>
          <td><strong>${a(g.sku||"")}</strong></td>
          <td>${a(g.name||"")}${g.altName?`<div class="print-alt-name">(${a(g.altName)})</div>`:""}</td>
          <td class="tc">${a(g.unit||"")}</td>
          <td class="tr">${h.formatQty(k.systemQty)}</td>
          <td class="tr">${h.formatQty(k.actualQty)}</td>
          <td class="tr"><strong>${S>0?"+":""}${h.formatQty(S)}</strong></td>
          <td class="tr">${h.formatMoney(k.unitPrice)}</td>
          <td class="tr">${H>0?"+":""}${h.formatMoney(H)}</td>
        </tr>`}).join("")}</tbody>
      </table>`,i=["Người lập phiếu","Tổ kiểm kê","Thủ kho","Giám đốc"]}const s=e.type!=="KK"?`<div class="print-amount-words">Tổng số tiền (viết bằng chữ): <strong>${a(h.numberToVietnameseWords(b))}</strong></div>`:"",I=i.map($=>`
      <div class="print-sign-box">
        <div class="print-sign-title">${a($)}</div>
        <div class="print-sign-sub">(Ký, họ tên)</div>
      </div>`).join("");return`
    <div class="${u}">
      <div class="print-company-bar">
        <div>
          <div class="print-company-name">${a(n.companyName||"CHỨNG TỪ KHO")}</div>
          ${n.companyAddress?`<div class="print-company-sub">${a(n.companyAddress)}</div>`:""}
          ${n.companyPhone||n.companyTaxCode?`<div class="print-company-sub">${n.companyPhone?`ĐT: ${a(n.companyPhone)}`:""} ${n.companyTaxCode?`— MST: ${a(n.companyTaxCode)}`:""}</div>`:""}
        </div>
        <div class="print-doc-badge">
          <div><strong>Số phiếu:</strong> ${a(e.docNo)}</div>
          <div>${a(v)}</div>
        </div>
      </div>

      <h1 class="print-doc-title">${a(y)}</h1>
      ${e.status==="CANCELLED"?'<div class="print-cancelled-stamp">CHỨNG TỪ ĐÃ HỦY</div>':""}
      ${d}
      ${f}
      ${s}

      <div class="print-sign-date">${a(v)}</div>
      <div class="print-sign-grid" style="grid-template-columns: repeat(${i.length}, 1fr)">
        ${I}
      </div>
    </div>`}const ve={renderDocumentHTML:Wn};let it=null;function He(e,t="info",o){const a=document.getElementById("toast-stack");if(!a)return;const n=document.createElement("div");n.className=`toast-item toast-${t}`;const r=t==="success"?"check":t==="error"?"alert":"package";n.innerHTML=`${V.svg(r,16)}<span>${h.escapeHTML(e)}</span>`,a.appendChild(n);const l=Number(o)||(t==="error"?5500:3600);setTimeout(()=>{n.parentNode&&n.parentNode.removeChild(n)},l)}function Rn(){return!!it}function It(){it&&(it(),it=null)}function Gt(e){It();const t=document.getElementById("modal-backdrop"),o=document.getElementById("modal-card"),a=document.getElementById("modal-title"),n=document.getElementById("modal-body"),r=document.getElementById("modal-footer");!t||!o||(o.className=`modal-card${e.size?` modal-${e.size}`:""}`,a.innerHTML=e.titleHTML||h.escapeHTML(e.title||""),n.innerHTML=e.bodyHTML||"",e.footerHTML?(r.innerHTML=e.footerHTML,r.style.display="flex"):(r.innerHTML="",r.style.display="none"),t.classList.remove("hidden"),typeof e.onMount=="function"&&e.onMount(n,r))}function At(){It();const e=document.getElementById("modal-backdrop");e&&e.classList.add("hidden")}function Un(e){return new Promise(t=>{const o=h.escapeHTML,a=e.danger?"btn-danger":"btn-primary",n=!!e.inputLabel,r=e.bodyHTML?e.bodyHTML:`<p class="dialog-message">${o(e.message||"")}</p>`;Gt({titleHTML:`${V.svg(e.danger?"alert":"check",17)}<span>${o(e.title||"Xác nhận")}</span>`,bodyHTML:`
        ${r}
        ${n?`
          <div class="field">
            <label class="field-label">${o(e.inputLabel)}</label>
            <input id="confirm-reason-input" class="input" placeholder="${o(e.inputPlaceholder||"")}" value="${o(e.defaultValue||"")}" />
          </div>`:""}`,footerHTML:`
        <div></div>
        <div class="toolbar-group">
          <button class="btn" id="dlg-cancel-btn">Hủy bỏ</button>
          <button class="btn ${a}" id="dlg-ok-btn">${o(e.confirmText||"Xác nhận")}</button>
        </div>`,onMount(l,c){const u=l.querySelector("#confirm-reason-input");u&&u.focus(),c.querySelector("#dlg-cancel-btn").onclick=()=>{At(),t(n?null:!1)},c.querySelector("#dlg-ok-btn").onclick=()=>{const y=u?u.value.trim():!0;if(n&&e.required&&!y){He("Vui lòng nhập đầy đủ lý do.","warning"),u.focus();return}At(),t(y)}}})})}function Xn(e,t,o){let a=t.settings&&t.settings.paperSize||"A4";function n(){return`
      <div class="toolbar">
        <div class="toolbar-group">
          <span class="fw-600">Khổ giấy in:</span>
          <button class="pill-btn ${a==="A4"?"active":""}" data-paper="A4">Khổ A4 (210mm)</button>
          <button class="pill-btn ${a==="A5"?"active":""}" data-paper="A5">Khổ A5 (148mm)</button>
        </div>
        <div class="muted text-xs">Chọn "Lưu dưới dạng PDF" trong hộp thoại in nếu cần lưu file PDF.</div>
      </div>
      <div class="print-preview-wrap" id="print-preview-holder">
        ${ve.renderDocumentHTML(e,t,a)}
      </div>`}Gt({titleHTML:`${V.svg("printer",17)}<span>Xem trước &amp; In phiếu ${h.escapeHTML(e.docNo)}</span>`,size:"xl",bodyHTML:n(),footerHTML:`
      <div class="muted text-xs">Bản in đầy đủ thông tin chứng từ và chữ ký</div>
      <div class="toolbar-group">
        <button class="btn" id="btn-print-close">Đóng</button>
        <button class="btn btn-primary" id="btn-print-exec">${V.svg("printer",15)} In phiếu / Xuất PDF</button>
      </div>`,onMount(r,l){function c(){r.querySelectorAll("[data-paper]").forEach(u=>{u.onclick=()=>{a=u.getAttribute("data-paper"),typeof o=="function"&&o(a),r.innerHTML=n(),c()}})}c(),l.querySelector("#btn-print-close").onclick=At,l.querySelector("#btn-print-exec").onclick=()=>{const u=document.getElementById("print-root");if(!u)return;u.innerHTML=ve.renderDocumentHTML(e,t,a);let y=document.getElementById("dynamic-page-style");y||(y=document.createElement("style"),y.id="dynamic-page-style",document.head.appendChild(y)),y.textContent=a==="A5"?"@page { size: A5 landscape; margin: 8mm; }":"@page { size: A4 portrait; margin: 12mm; }",window.print()}}})}function jn(e,t,o,a,n={}){if(!e)return;const r=!!n.allowCustom;let l=null,c=[],u=r?-1:0;function y(){l&&l.parentNode&&l.parentNode.removeChild(l),l=null,window.removeEventListener("scroll",d,!0),document.removeEventListener("mousedown",i),it===y&&(it=null)}function d(){if(!l)return;const p=e.getBoundingClientRect(),v=window.innerHeight-p.bottom,s=Math.min(Math.max(300,p.width+110),window.innerWidth-16);l.style.width=`${s}px`,l.style.left=`${Math.max(8,Math.min(p.left,window.innerWidth-s-8))}px`,v<230&&p.top>240?(l.style.top="auto",l.style.bottom=`${window.innerHeight-p.top+4}px`):(l.style.bottom="auto",l.style.top=`${p.bottom+4}px`)}function f(p){if(!l)return;const v=String(e.value||"").trim(),s=h.normalizeText(v),I=typeof n.sortFn=="function"?(t||[]).slice().sort(n.sortFn):t||[],$=!!s&&I.some(k=>h.normalizeText(k.sku)===s);if(c=p&&$||!s?I.slice(0,40):I.filter(k=>h.normalizeText(`${k.sku} ${k.name} ${k.altName||""} ${k.locationShelf||""} ${k.locationBox||""}`).includes(s)).slice(0,40),u>=c.length&&(u=r?-1:0),c.length===0){l.innerHTML=r?'<div class="sku-option"><div class="muted">Mã mới — nhập Tên hàng bên cạnh, hệ thống tự lưu vào danh mục</div></div>':'<div class="sku-option"><div class="muted">Không tìm thấy mã hàng phù hợp</div></div>';return}const w=h.escapeHTML;l.innerHTML=c.map((k,m)=>{const g=typeof o=="function"?o(k):"";return`
          <div class="sku-option ${m===u?"highlighted":""}" data-idx="${m}">
            <div class="sku-option-top">
              <span>${w(k.sku)} — ${w(k.name)}</span>
              ${k.unit?`<span class="badge badge-neutral">${w(k.unit)}</span>`:""}
            </div>
            ${k.altName?`<div class="sku-option-alt">Tên truyền thống: ${w(k.altName)}</div>`:""}
            <div class="sku-option-sub">
              <span>Vị trí: ${w(h.formatLocation(k))}</span>
              <span>${w(g)}</span>
            </div>
          </div>`}).join(""),l.querySelectorAll(".sku-option[data-idx]").forEach(k=>{k.onmousedown=m=>{m.preventDefault();const g=parseInt(k.getAttribute("data-idx"),10);c[g]&&(y(),a(c[g]))}})}function b(p){It(),l=document.createElement("div"),l.className="sku-dropdown",document.body.appendChild(l),it=y,d(),f(p),window.addEventListener("scroll",d,!0),document.addEventListener("mousedown",i)}function i(p){p.target!==e&&(!l||!l.contains(p.target))&&y()}e.addEventListener("focus",()=>{u=r?-1:0,b(!0)}),e.addEventListener("input",()=>{u=r?-1:0,l?f(!1):b(!1)}),e.addEventListener("keydown",p=>{if(p.key==="Tab"){y();return}if(l)if(p.key==="ArrowDown")p.preventDefault(),c.length>0&&(u=(u+1)%c.length,f());else if(p.key==="ArrowUp")p.preventDefault(),c.length>0&&(u=u<=0?c.length-1:u-1,f());else if(p.key==="Enter")if(c.length>0&&(u>=0||!r)){p.preventDefault();const v=c[u>=0?u:0];y(),a(v)}else r&&(y(),typeof n.onCustomEnter=="function"&&n.onCustomEnter());else p.key==="Escape"&&y()})}function zn(e,t,o,a={}){if(!e)return;const n=a.newHintPrefix||"Tự lưu mới";let r=null,l=[],c=-1;function u(){r&&r.parentNode&&r.parentNode.removeChild(r),r=null,window.removeEventListener("scroll",y,!0),document.removeEventListener("mousedown",b),it===u&&(it=null)}function y(){if(!r)return;const i=e.getBoundingClientRect(),p=a.minWidth||210,v=Math.min(Math.max(i.width,p),window.innerWidth-16);let s=i.left;s+v>window.innerWidth-8&&(s=Math.max(8,window.innerWidth-v-8)),r.style.left=`${s}px`,r.style.width=`${v}px`,r.style.minWidth=`${p}px`,window.innerHeight-i.bottom<180&&i.top>200?(r.style.top="auto",r.style.bottom=`${window.innerHeight-i.top+4}px`):(r.style.bottom="auto",r.style.top=`${i.bottom+4}px`)}function d(i){if(!r)return;const p=typeof t=="function"?t()||[]:[],v=String(e.value||"").trim(),s=h.normalizeText(v),I=p.some(g=>h.normalizeText(g.label)===s||g.sub&&h.normalizeText(g.sub)===s);l=i||!s||I?p.slice(0,35):p.filter(g=>h.normalizeText(`${g.label} ${g.sub||""}`).includes(s)).slice(0,35),c>=l.length&&(c=-1);const $=h.escapeHTML,w=l.map((g,S)=>{const H=v&&h.normalizeText(g.label)===s;return`
          <div class="sku-option ${S===c?"highlighted":""}" data-idx="${S}">
            <div class="sku-option-top">
              <span>${$(g.label)}</span>
              ${H?'<span class="badge badge-success">Đang chọn</span>':g.sub?`<span class="muted text-2xs">${$(g.sub)}</span>`:""}
            </div>
          </div>`}).join(""),k=v&&!I?`<div class="sku-option sku-option-create" data-create-custom="1">
             <div class="sku-option-top text-brand">
               <span>+ ${$(n)}: "${$(v)}"</span>
             </div>
           </div>`:"";if(!w&&!k){if(a.hideWhenEmpty){u();return}r.innerHTML='<div class="sku-option"><div class="muted">Gõ tên mới để tự động tạo &amp; lưu</div></div>';return}r.innerHTML=w+k,r.querySelectorAll(".sku-option[data-idx]").forEach(g=>{g.onmousedown=S=>{S.preventDefault();const H=parseInt(g.getAttribute("data-idx"),10);l[H]&&(u(),o(l[H]))}});const m=r.querySelector("[data-create-custom]");m&&(m.onmousedown=g=>{g.preventDefault(),u(),o({id:"",label:v,isCustom:!0})})}function f(i){e.disabled||e.readOnly||(It(),r=document.createElement("div"),r.className="sku-dropdown quick-dropdown",document.body.appendChild(r),it=u,y(),d(i),window.addEventListener("scroll",y,!0),document.addEventListener("mousedown",b))}function b(i){i.target!==e&&(!r||!r.contains(i.target))&&u()}e.addEventListener("focus",()=>{e.disabled||e.readOnly||(a.selectOnFocus&&typeof e.select=="function"&&e.select(),c=-1,f(!0))}),e.addEventListener("click",()=>{!r&&!e.disabled&&!e.readOnly&&(c=-1,f(!0))}),e.addEventListener("input",()=>{e.disabled||e.readOnly||(c=-1,r?d(!1):f(!1))}),e.addEventListener("keydown",i=>{if(i.key==="Tab"||i.key==="Escape"){u();return}if(r){if(i.key==="ArrowDown")i.preventDefault(),l.length>0&&(c=(c+1)%l.length,d(!1));else if(i.key==="ArrowUp")i.preventDefault(),l.length>0&&(c=c<=0?l.length-1:c-1,d(!1));else if(i.key==="Enter"){if(i.preventDefault(),l.length>0&&c>=0){const p=l[c];u(),o(p)}else u();typeof a.onEnter=="function"&&a.onEnter()}}})}function _n(e,t,o=30){const a=Array.isArray(e)?e:[],n=a.length,r=Math.max(1,Math.ceil(n/o)),l=Math.max(1,Math.min(Number(t)||1,r)),c=(l-1)*o;return{items:a.slice(c,c+o),page:l,totalPages:r,totalItems:n,startIdx:c}}function Gn(e,t){return!t||t.totalPages<=1?"":`
    <div class="pager-bar" id="${e}">
      <span class="muted text-xs">Trang <strong>${t.page}</strong>/${t.totalPages} (${t.totalItems} dòng)</span>
      <div class="toolbar-group toolbar-tight">
        <button class="btn btn-xs" data-pg="${t.page-1}" ${t.page<=1?"disabled":""}>← Trước</button>
        <button class="btn btn-xs" data-pg="${t.page+1}" ${t.page>=t.totalPages?"disabled":""}>Sau →</button>
      </div>
    </div>`}function Jn(e,t,o){const a=e.querySelector(`#${t}`);a&&a.querySelectorAll("[data-pg]").forEach(n=>{n.onclick=()=>{if(n.disabled)return;const r=parseInt(n.getAttribute("data-pg"),10);r>=1&&o(r)}})}const D={toast:He,hasOpenDropdown:Rn,closeAllDropdowns:It,openModal:Gt,closeModal:At,confirmDialog:Un,openPrintModal:Xn,attachSkuCombobox:jn,attachQuickCombobox:zn,paginate:_n,renderPagerHTML:Gn,bindPager:Jn},Ct="kho_erp_opening_draft_v1";function Yn(){try{if(typeof localStorage>"u")return{};const e=localStorage.getItem(Ct),t=e?JSON.parse(e):{};return t&&typeof t=="object"?t:{}}catch{return{}}}function Zn(e){try{if(typeof localStorage>"u")return;const t={};Object.keys(e||{}).forEach(o=>{const a=e[o];a&&a.dirty&&(t[o]={docDate:a.docDate,lines:a.lines||{}})}),Object.keys(t).length===0?localStorage.removeItem(Ct):localStorage.setItem(Ct,JSON.stringify(t))}catch{}}function Qe(){try{typeof localStorage<"u"&&localStorage.removeItem(Ct)}catch{}}function Lt(e,t){const o=Object.keys(t||{});if(o.length===0)return{ok:!1,error:"Chưa có dữ liệu kho cần lưu."};const a={};(e.warehouses||[]).forEach(b=>{a[b.id]=b});const n=o.filter(b=>!!a[b]);if(n.length===0)return{ok:!1,error:"Kho đã chọn không tồn tại."};let r=(e.documents||[]).slice(),l=0,c=0,u=0;const y=[],d={};for(let b=0;b<n.length;b++){const i=n[b],p=t[i]||{},v=p.docDate;if(!v)return{ok:!1,error:`Vui lòng chọn Ngày chốt đầu kỳ cho ${(a[i]||{}).name||i}.`};const s=p.lines||{},I=r.find(g=>g.type==="DK"&&g.status==="APPROVED"&&g.warehouseId===i),$=[];let w=0,k=0;(e.products||[]).forEach(g=>{const S=s[g.id];if(!S)return;const H=Number(S.qty)||0,Q=Number(S.unitPrice)||0;if(H<=0||Q<0)return;const z=Math.round(H*Q);w=Math.round((w+H)*1e3)/1e3,k+=z,Q>0&&!d[g.id]&&(d[g.id]=Q),$.push({id:h.uid("ln"),productId:g.id,qty:H,unitPrice:Q,total:z,warehouseId:i,locationText:h.formatLocation(g),note:String(S.note||"").trim()})}),r=r.filter(g=>!(g.type==="DK"&&g.status==="APPROVED"&&g.warehouseId===i));const m=a[i];if($.length>0){const g=m&&m.code?m.code:"KHO";r.push({id:I?I.id:h.uid("doc"),type:"DK",docNo:I?I.docNo:`DK-${g}`,docDate:v,supplierId:"",warehouseId:i,status:"APPROVED",note:"Bảng số dư đầu kỳ",createdBy:e.settings&&e.settings.currentOperator||"Thủ kho",createdAt:I?I.createdAt:new Date().toISOString(),approvedAt:new Date().toISOString(),lines:$})}l+=$.length,c=Math.round((c+w)*1e3)/1e3,u+=k,y.push({warehouseId:i,whName:m?m.name:i,count:$.length,totalQty:w,totalValue:k})}const f=G.replayLedger({...e,documents:r});if(f.negativeViolation){const b=f.negativeViolation;return{ok:!1,error:`Không thể lưu vì mặt hàng [${b.sku} - ${b.productName}] tại ${b.warehouseName} đã có phiếu xuất/chuyển kho [${b.docNo}] ngày ${h.formatDateVN(b.docDate)}, nếu sửa đầu kỳ sẽ bị âm ${h.formatQty(b.balanceQty)}.`}}return e.documents=r,e.products=(e.products||[]).map(b=>d[b.id]&&!(Number(b.refImportPrice)>0)?{...b,refImportPrice:d[b.id]}:b),{ok:!0,whCount:y.length,count:l,totalQty:c,totalValue:u,whName:y.map(b=>b.whName).join(", "),details:y}}function ta(e,t,o,a){return t?o?Lt(e,{[t]:{docDate:o,lines:a||{}}}):{ok:!1,error:"Vui lòng chọn Ngày chốt đầu kỳ."}:{ok:!1,error:"Vui lòng chọn Kho."}}function ea(e,t,o){const{state:a,ledger:n}=t,r=h.escapeHTML,l=t.viewState.master||(t.viewState.master={tab:"products",search:"",whFilter:"ALL",partnerType:"ALL",page:1}),c=o&&o!=="catalog"?o:l.tab||"products";e.innerHTML=`
    <div class="subtabs" id="master-subtabs">
      <button class="subtab-btn ${c==="products"?"active":""}" data-mtab="products">Hàng hóa (${a.products.length})</button>
      <button class="subtab-btn ${c==="opening"?"active":""}" data-mtab="opening">Số dư đầu kỳ</button>
      <button class="subtab-btn ${c==="warehouses"?"active":""}" data-mtab="warehouses">Kho hàng (${a.warehouses.length})</button>
      <button class="subtab-btn ${c==="partners"?"active":""}" data-mtab="partners">NCC &amp; Người nhận (${a.partners.length})</button>
    </div>
    <div id="master-tab-body"></div>`,e.querySelectorAll("#master-subtabs [data-mtab]").forEach(y=>{y.onclick=()=>{l.tab=y.getAttribute("data-mtab"),t.rerender()}});const u=e.querySelector("#master-tab-body");c==="opening"?ra(u,t,a,l,r):c==="warehouses"?oa(u,t,a,n,r):c==="partners"?sa(u,t,a,l,r):na(u,t,a,n,l,r)}function na(e,t,o,a,n,r){const l={};(o.warehouses||[]).forEach(i=>{l[i.id]=i});const c=h.normalizeText(n.search||""),u=(o.products||[]).filter(i=>{if(n.whFilter!=="ALL"&&i.defaultWarehouseId!==n.whFilter)return!1;if(c){const p=(l[i.defaultWarehouseId]||{}).name||"";if(!h.normalizeText(`${i.sku} ${i.name} ${i.altName||""} ${i.unit} ${p} ${i.locationShelf||""} ${i.locationBox||""} ${i.locationNote||""}`).includes(c))return!1}return!0}),y=['<option value="ALL">Tất cả kho mặc định</option>'].concat((o.warehouses||[]).map(i=>`<option value="${r(i.id)}" ${n.whFilter===i.id?"selected":""}>${r(i.name)}</option>`)).join(""),d=D.paginate(u,n.page,30);n.page=d.page,e.innerHTML=`
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${V.svg("package",17)}<span>Danh mục Hàng hóa (${u.length}/${o.products.length})</span></h2>
        <div class="toolbar-group">
          <button class="btn btn-sm" id="btn-import-excel">${V.svg("upload",14)} Import Excel (.xlsx)</button>
          <button class="btn btn-primary btn-sm" id="btn-add-product">${V.svg("plus",14)} Thêm mặt hàng</button>
        </div>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="toolbar-group">
            <div class="search-wrap">
              ${V.svg("search",14)}
              <input class="input input-sm w-search-md" id="master-prod-search" placeholder="Mã hàng, tên kỹ thuật, truyền thống, kệ/hộp..." value="${r(n.search)}" />
            </div>
            <select class="select select-sm w-wh-filter" id="master-prod-wh">${y}</select>
          </div>
        </div>

        <div class="table-wrap table-wrap-sticky">
          <table class="erp-table catalog-table">
            <thead>
              <tr>
                <th class="col-sticky-1 tc">STT</th>
                <th class="col-sticky-2 tl">Mã hàng</th>
                <th class="tl">Tên kỹ thuật</th>
                <th class="tl">Tên truyền thống</th>
                <th class="tc cat-col-unit">ĐVT</th>
                <th class="tl cat-col-wh">Kho mặc định</th>
                <th class="tl cat-col-loc">Vị trí</th>
                <th class="tc cat-col-status">Trạng thái</th>
                <th class="tr cat-col-price">Đơn giá TK</th>
                <th class="tr cat-col-stock">Tồn</th>
                <th class="tc cat-col-act">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${u.length===0?'<tr><td colspan="11" class="tc muted empty-cell">Chưa có mặt hàng phù hợp.</td></tr>':d.items.map((i,p)=>{const v=l[i.defaultWarehouseId],s=v?v.name:"—",I=h.formatLocation(i),$=G.getStockInfo(a,"ALL",i.id),w=G.evaluateAlertStatus(i,$.qty,o.settings),k=i.note?`${i.name} — ${i.note}`:i.name,m=i.locationNote?`${I} (${i.locationNote})`:I;return`
                    <tr>
                      <td class="col-sticky-1 tc muted tnum">${d.startIdx+p+1}</td>
                      <td class="col-sticky-2 cell-truncate" title="${r(i.sku)}"><button class="sku-link mono" data-stockcard="${r(i.id)}">${r(i.sku)}</button></td>
                      <td class="fw-600 cell-truncate cat-col-tech" title="${r(k)}">${r(i.name)}</td>
                      <td class="cell-truncate cat-col-alt" title="${r(i.altName||"")}">${i.altName?r(i.altName):'<span class="muted">—</span>'}</td>
                      <td class="tc">${r(i.unit)}</td>
                      <td class="cell-truncate cat-col-wh" title="${r(s)}">${r(s)}</td>
                      <td class="cell-truncate cat-col-loc" title="${r(m)}">${r(I)}</td>
                      <td class="tc">
                        <span class="badge ${w.badgeClass}">${r(w.label)}</span>
                      </td>
                      <td class="tr">${h.formatMoney(i.refImportPrice||0)}</td>
                      <td class="tr fw-700">${h.formatQty($.qty)}</td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-edit-prod="${r(i.id)}" title="Sửa">${V.svg("edit",13)}</button>
                          <button class="btn btn-xs btn-outline-danger" data-del-prod="${r(i.id)}" title="Xóa">${V.svg("trash",13)}</button>
                        </div>
                      </td>
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>
        ${D.renderPagerHTML("master-prod-pager",d)}
      </div>
    </div>`,D.bindPager(e,"master-prod-pager",i=>{n.page=i,t.rerender()});const f=e.querySelector("#master-prod-search");f&&(f.oninput=()=>{n.search=f.value,n.page=1,t.rerenderKeepFocus("master-prod-search",f.selectionStart)});const b=e.querySelector("#master-prod-wh");b&&(b.onchange=()=>{n.whFilter=b.value,n.page=1,t.rerender()}),e.querySelector("#btn-add-product").onclick=()=>{Ft(t,null)},e.querySelector("#btn-import-excel").onclick=()=>{aa(t)},e.querySelectorAll("[data-stockcard]").forEach(i=>{i.onclick=()=>{t.openStockCard(i.getAttribute("data-stockcard"),"ALL")}}),e.querySelectorAll("[data-edit-prod]").forEach(i=>{i.onclick=()=>{const p=o.products.find(v=>v.id===i.getAttribute("data-edit-prod"));p&&Ft(t,p)}}),e.querySelectorAll("[data-del-prod]").forEach(i=>{i.onclick=async()=>{const p=i.getAttribute("data-del-prod"),v=o.products.find($=>$.id===p);if(!v)return;if((o.documents||[]).some($=>($.lines||[]).some(w=>w.productId===p))){D.toast(`Không thể xóa [${v.sku}] vì đã phát sinh trong chứng từ kho.`,"error");return}await D.confirmDialog({title:"Xóa mặt hàng",message:`Bạn chắc chắn muốn xóa mặt hàng "${v.sku} - ${v.name}" khỏi danh mục?`,danger:!0,confirmText:"Xóa mặt hàng"})&&t.mutateState($=>{$.products=$.products.filter(w=>w.id!==p),t.pushAudit($,"XÓA HÀNG HÓA","PRODUCT",v.sku,`Xóa mặt hàng ${v.sku} - ${v.name}`)},"Đã xóa mặt hàng.")}})}function Ft(e,t,o){const a=h.escapeHTML,{state:n}=e,r=!!t,l=n.settings&&n.settings.defaultMinStock!==void 0?Number(n.settings.defaultMinStock):3,c=G.defaultThresholdsForMin(l),u=t||{sku:"",name:"",altName:"",unit:"",customThreshold:!1,minStock:c.minStock,warningStock:c.warningStock,criticalStock:c.criticalStock,defaultWarehouseId:o||n.warehouses[0]&&n.warehouses[0].id||"",locationShelf:"",locationBox:"",locationNote:"",refImportPrice:0,note:""},y=(n.warehouses||[]).map(d=>`<option value="${a(d.id)}" ${u.defaultWarehouseId===d.id?"selected":""}>${a(d.name)}</option>`).join("");D.openModal({titleHTML:`${V.svg("package",17)}<span>${r?`Sửa Hàng hóa: ${a(u.sku)}`:"Thêm Mặt hàng"}</span>`,size:"lg",bodyHTML:`
      <form id="prod-form" class="form-grid" onsubmit="return false">
        <div class="field">
          <label class="field-label">Mã hàng *</label>
          <input class="input mono" id="pf-sku" value="${a(u.sku)}" placeholder="VT-LOC-09" required />
        </div>
        <div class="field">
          <label class="field-label">Tên kỹ thuật *</label>
          <input class="input" id="pf-name" value="${a(u.name)}" placeholder="VD: Lọc nhiên liệu tinh DL08K" required />
        </div>
        <div class="field span-full">
          <label class="field-label">Tên truyền thống (tùy chọn)</label>
          <input class="input" id="pf-altname" value="${a(u.altName||"")}" placeholder="VD: Lọc dầu tinh / tên gọi quen thuộc..." />
        </div>
        <div class="field">
          <label class="field-label">ĐVT *</label>
          <input class="input" id="pf-unit" value="${a(u.unit)}" placeholder="Chọn hoặc gõ ĐVT..." autocomplete="off" required />
        </div>
        <div class="field">
          <label class="field-label">Kho mặc định *</label>
          <select class="select" id="pf-wh">${y}</select>
        </div>
        <div class="field">
          <label class="field-label">Kệ hàng</label>
          <input class="input" id="pf-shelf" value="${a(u.locationShelf||"")}" placeholder="Kệ A1" />
        </div>
        <div class="field">
          <label class="field-label">Hộp / Ngăn</label>
          <input class="input" id="pf-box" value="${a(u.locationBox||"")}" placeholder="Hộp B2" />
        </div>
        <div class="field">
          <label class="field-label">Giá nhập tham khảo (đ)</label>
          <input class="input num" type="number" min="0" step="any" id="pf-price" value="${Number(u.refImportPrice)||0}" />
        </div>
        <div class="field">
          <label class="field-label">Ghi chú</label>
          <input class="input" id="pf-note" value="${a(u.note||"")}" />
        </div>

        <details class="form-details span-full" ${u.customThreshold?"open":""}>
          <summary class="form-details-summary">Tùy chọn nâng cao</summary>
          <div class="form-grid mt-sm">
            <div class="field span-full">
              <label class="checkbox-label">
                <input type="checkbox" id="pf-custom-th" ${u.customThreshold?"checked":""} />
                <span>Đặt ngưỡng cảnh báo riêng cho mã này</span>
              </label>
            </div>
            <div class="field">
              <label class="field-label">Mức an toàn (Xanh ≥)</label>
              <input class="input num" type="number" min="0" step="any" id="pf-min" value="${u.minStock??c.minStock}" ${u.customThreshold?"":"disabled"} />
            </div>
            <div class="field">
              <label class="field-label">Sắp hết (Vàng ≤)</label>
              <input class="input num" type="number" min="0" step="any" id="pf-warn" value="${u.warningStock??c.warningStock}" ${u.customThreshold?"":"disabled"} />
            </div>
            <div class="field">
              <label class="field-label">Cần nhập (Đỏ ≤)</label>
              <input class="input num" type="number" min="0" step="any" id="pf-crit" value="${u.criticalStock??c.criticalStock}" ${u.customThreshold?"":"disabled"} />
            </div>
            <div class="field">
              <label class="field-label">Mô tả vị trí</label>
              <input class="input" id="pf-locnote" value="${a(u.locationNote||"")}" />
            </div>
          </div>
        </details>
      </form>`,footerHTML:`
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="pf-cancel">Hủy</button>
        <button class="btn btn-primary" id="pf-save">${r?"Lưu thay đổi":"Thêm mặt hàng"}</button>
      </div>`,onMount(d,f){const b=d.querySelector("#pf-unit");b&&D.attachQuickCombobox(b,()=>h.getUnitSuggestions(n,[b.value]).map($=>({id:$,label:$,sub:""})),$=>{b.value=$.label},{newHintPrefix:"Dùng ĐVT mới",selectOnFocus:!0,hideWhenEmpty:!0,minWidth:180});const i=d.querySelector("#pf-custom-th"),p=d.querySelector("#pf-min"),v=d.querySelector("#pf-warn"),s=d.querySelector("#pf-crit");let I=!1;i.onchange=()=>{const $=i.checked;p.disabled=!$,v.disabled=!$,s.disabled=!$},v.oninput=()=>{I=!0},s.oninput=()=>{I=!0},p.oninput=()=>{if(!I){const $=G.defaultThresholdsForMin(p.value);v.value=$.warningStock,s.value=$.criticalStock}},f.querySelector("#pf-cancel").onclick=D.closeModal,f.querySelector("#pf-save").onclick=()=>{const $=d.querySelector("#pf-sku").value.trim(),w=d.querySelector("#pf-name").value.trim(),k=d.querySelector("#pf-altname"),m=k?k.value.trim():"",g=d.querySelector("#pf-unit").value.trim()||"Cái",S=d.querySelector("#pf-wh").value,H=Math.max(0,Math.round(Number(d.querySelector("#pf-price").value)||0)),Q=i.checked,z=Q?Math.max(0,Number(p.value)||0):c.minStock,P=Q?Math.max(0,Number(v.value)||0):c.warningStock,x=Q?Math.max(0,Number(s.value)||0):c.criticalStock;if(!$||!w){D.toast("Vui lòng nhập Mã hàng và Tên kỹ thuật.","warning");return}const T=n.products.find(M=>M.id!==(t&&t.id)&&String(M.sku||"").trim().toUpperCase()===$.toUpperCase());if(T){D.toast(`Mã hàng "${$}" đã tồn tại (${T.name}).`,"error");return}if(Q&&(x>P||P>z)){D.toast("Ngưỡng phải thỏa: Cần nhập ≤ Sắp hết ≤ Mức an toàn.","warning");return}const O={id:r?t.id:h.uid("pr"),sku:$,name:w,altName:m,unit:g,customThreshold:Q,minStock:z,warningStock:P,criticalStock:x,defaultWarehouseId:S,locationShelf:d.querySelector("#pf-shelf").value.trim(),locationBox:d.querySelector("#pf-box").value.trim(),locationNote:d.querySelector("#pf-locnote").value.trim(),refImportPrice:H,note:d.querySelector("#pf-note").value.trim()};D.closeModal(),e.mutateState(M=>{r?(M.products=M.products.map(K=>K.id===O.id?O:K),e.pushAudit(M,"CẬP NHẬT HÀNG HÓA","PRODUCT",O.sku,`Cập nhật ${O.sku} - ${O.name}`)):(M.products.push(O),e.pushAudit(M,"THÊM HÀNG HÓA","PRODUCT",O.sku,`Thêm mới ${O.sku} - ${O.name}`))},r?"Đã cập nhật hàng hóa.":"Đã thêm mặt hàng mới.")}}})}function aa(e){const t=h.escapeHTML;let o=[];D.openModal({titleHTML:`${V.svg("fileSpreadsheet",17)}<span>Import Hàng hóa &amp; Tồn đầu kỳ (.xlsx / .csv)</span>`,size:"xl",bodyHTML:`
      <div class="toolbar">
        <div class="toolbar-group">
          <button class="btn btn-sm" id="imp-dl-template">${V.svg("download",14)} Tải file mẫu Excel (.xlsx)</button>
          <label class="btn btn-primary btn-sm file-btn-label">
            ${V.svg("upload",14)} Chọn file .xlsx / .csv
            <input type="file" id="imp-file-input" accept=".xlsx,.csv" class="sr-only" />
          </label>
        </div>
        <div class="toolbar-group">
          <label class="checkbox-label">
            <input type="checkbox" id="imp-update-dup" /> Cập nhật nếu Mã hàng đã tồn tại
          </label>
        </div>
      </div>
      <div id="imp-preview-area">
        <div class="muted tc empty-dropzone">
          Chưa có file được chọn. Hỗ trợ định dạng <strong>.xlsx</strong> và <strong>.csv</strong> (UTF-8).
        </div>
      </div>`,footerHTML:`
      <div id="imp-summary" class="muted text-xs">Chờ nạp dữ liệu...</div>
      <div class="toolbar-group">
        <button class="btn" id="imp-cancel">Đóng</button>
        <button class="btn btn-primary" id="imp-commit" disabled>${V.svg("check",14)} Xác nhận Import vào Kho</button>
      </div>`,onMount(a,n){const r=a.querySelector("#imp-preview-area"),l=n.querySelector("#imp-summary"),c=n.querySelector("#imp-commit");a.querySelector("#imp-dl-template").onclick=()=>{Mt.downloadImportTemplate(e.state.warehouses),D.toast("Đã tải xuống file Excel mẫu.","success")},n.querySelector("#imp-cancel").onclick=D.closeModal,a.querySelector("#imp-file-input").onchange=async u=>{const y=u.target.files&&u.target.files[0];if(y)try{const d=await Mt.readSpreadsheetFile(y);o=Mt.mapProductImportRows(d,e.state.products,e.state.warehouses);const f=o.filter(i=>i.errors.length>0).length,b=o.filter(i=>i.errors.length===0&&i.openQty>0).length;l.textContent=`Đọc được ${o.length} dòng (${f} dòng lỗi, ${b} dòng có SL tồn đầu kỳ).`,c.disabled=o.filter(i=>i.errors.length===0).length===0,r.innerHTML=`
            <div class="table-wrap table-scroll-y">
              <table class="erp-table">
                <thead>
                  <tr>
                    <th>Dòng</th>
                    <th>Mã hàng</th>
                    <th>Tên kỹ thuật</th>
                    <th>Tên truyền thống</th>
                    <th>ĐVT</th>
                    <th>Kho mặc định</th>
                    <th>Vị trí</th>
                    <th class="tr">Tồn tối thiểu</th>
                    <th class="tr">SL tồn đầu</th>
                    <th class="tr">Đơn giá tồn đầu</th>
                    <th>Trạng thái đọc</th>
                  </tr>
                </thead>
                <tbody>
                  ${o.map(i=>{const p=i.errors.length>0?`<span class="badge badge-danger">${t(i.errors.join(", "))}</span>`:i.existsInCatalog?'<span class="badge badge-warning">Đã có mã này</span>':'<span class="badge badge-success">Mới · Hợp lệ</span>';return`
                        <tr>
                          <td class="tc tnum">${i.rowNum}</td>
                          <td class="mono fw-700">${t(i.sku)}</td>
                          <td>${t(i.name)}</td>
                          <td>${i.altName?t(i.altName):'<span class="muted">—</span>'}</td>
                          <td class="tc">${t(i.unit)}</td>
                          <td>${t(i.warehouseName)}</td>
                          <td>${t([i.locationShelf,i.locationBox].filter(Boolean).join(" - ")||"—")}</td>
                          <td class="tr">${h.formatQty(i.minStock)}</td>
                          <td class="tr fw-700">${h.formatQty(i.openQty)}</td>
                          <td class="tr">${h.formatMoney(i.openPrice)}</td>
                          <td>${p}</td>
                        </tr>`}).join("")}
                </tbody>
              </table>
            </div>`}catch(d){D.toast(d.message||"Không thể đọc file Excel.","error")}},c.onclick=()=>{const u=a.querySelector("#imp-update-dup").checked,y=o.filter(d=>d.errors.length===0);y.length!==0&&(D.closeModal(),e.mutateState(d=>{let f=0,b=0;const i={};y.forEach(s=>{let I=s.existingId;if(s.existsInCatalog?u&&(d.products=d.products.map($=>$.id!==s.existingId?$:{...$,name:s.name,altName:s.hasAltNameCol?s.altName||"":$.altName||"",unit:s.unit,minStock:s.minStock,warningStock:s.warningStock,criticalStock:s.criticalStock,defaultWarehouseId:s.defaultWarehouseId||$.defaultWarehouseId,locationShelf:s.locationShelf,locationBox:s.locationBox,locationNote:s.locationNote,refImportPrice:s.refImportPrice||$.refImportPrice}),b++):(I=h.uid("pr"),d.products.push({id:I,sku:s.sku,name:s.name,altName:s.altName||"",unit:s.unit,minStock:s.minStock,warningStock:s.warningStock,criticalStock:s.criticalStock,defaultWarehouseId:s.defaultWarehouseId,locationShelf:s.locationShelf,locationBox:s.locationBox,locationNote:s.locationNote,refImportPrice:s.refImportPrice,note:"Import từ Excel"}),f++),s.openQty>0&&I&&(!s.existsInCatalog||u)){const $=s.defaultWarehouseId||d.warehouses[0]&&d.warehouses[0].id;$&&(i[$]||(i[$]=[]),i[$].push({id:h.uid("ln"),productId:I,qty:s.openQty,unitPrice:s.openPrice,total:Math.round(s.openQty*s.openPrice),note:"Tồn đầu kỳ từ Excel",warehouseId:$,locationText:[s.locationShelf,s.locationBox].filter(Boolean).join(" - ")}))}});const p=h.todayISO();let v=0;Object.keys(i).forEach(s=>{const I=h.generateDocNo("PN",p,d.documents);d.documents.push({id:h.uid("doc"),type:"PN",docNo:I,docDate:p,supplierId:"",warehouseId:s,status:"APPROVED",note:"Nhập tồn đầu kỳ từ file Excel",createdBy:d.settings.currentOperator,createdAt:new Date().toISOString(),approvedAt:new Date().toISOString(),lines:i[s]}),v++}),e.pushAudit(d,"IMPORT EXCEL","PRODUCT","EXCEL",`Thêm mới ${f} mã, cập nhật ${b} mã, tạo ${v} phiếu nhập tồn đầu kỳ`)},"Import dữ liệu từ Excel thành công."))}}})}function oa(e,t,o,a,n){const r={};(o.warehouses||[]).forEach(l=>{r[l.id]={skuSet:{},qty:0,value:0}}),Object.keys(a.balances).forEach(l=>{const c=a.balances[l];r[c.warehouseId]||(r[c.warehouseId]={skuSet:{},qty:0,value:0}),c.qty>0&&(r[c.warehouseId].skuSet[c.productId]=!0,r[c.warehouseId].qty+=c.qty,r[c.warehouseId].value+=c.value)}),e.innerHTML=`
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${V.svg("warehouse",17)}<span>Danh mục Kho hàng (${o.warehouses.length})</span></h2>
        <button class="btn btn-primary btn-sm" id="btn-add-wh">${V.svg("plus",14)} Thêm kho mới</button>
      </div>
      <div class="panel-body">
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th>Mã kho</th>
                <th>Tên kho</th>
                <th>Địa chỉ / Khu vực</th>
                <th>Thủ kho phụ trách</th>
                <th class="tr">Số mặt hàng đang tồn</th>
                <th class="tr">Tổng SL tồn</th>
                <th class="tr">Giá trị tồn kho</th>
                <th class="tc" style="width:86px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${o.warehouses.map((l,c)=>{const u=r[l.id]||{skuSet:{},qty:0,value:0};return`
                    <tr>
                      <td class="tc muted tnum">${c+1}</td>
                      <td class="mono fw-700">${n(l.code)}</td>
                      <td>
                        <div class="fw-600">${n(l.name)}</div>
                        ${l.note?`<div class="muted text-2xs">${n(l.note)}</div>`:""}
                      </td>
                      <td>${n(l.address||"—")}</td>
                      <td>${n(l.manager||"—")}</td>
                      <td class="tr fw-600">${Object.keys(u.skuSet).length}</td>
                      <td class="tr fw-600">${h.formatQty(u.qty)}</td>
                      <td class="tr fw-700">${h.formatMoney(u.value)} đ</td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-edit-wh="${n(l.id)}">${V.svg("edit",13)}</button>
                          <button class="btn btn-xs btn-outline-danger" data-del-wh="${n(l.id)}">${V.svg("trash",13)}</button>
                        </div>
                      </td>
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>`,e.querySelector("#btn-add-wh").onclick=()=>Wt(t,null),e.querySelectorAll("[data-edit-wh]").forEach(l=>{l.onclick=()=>{const c=o.warehouses.find(u=>u.id===l.getAttribute("data-edit-wh"));c&&Wt(t,c)}}),e.querySelectorAll("[data-del-wh]").forEach(l=>{l.onclick=async()=>{const c=l.getAttribute("data-del-wh"),u=o.warehouses.find(f=>f.id===c);if(!u)return;if((o.documents||[]).some(f=>f.warehouseId===c||f.fromWarehouseId===c||f.toWarehouseId===c||(f.lines||[]).some(b=>b.warehouseId===c))||(o.products||[]).some(f=>f.defaultWarehouseId===c)){D.toast(`Không thể xóa [${u.name}] vì đang gắn với hàng hóa hoặc chứng từ.`,"error");return}await D.confirmDialog({title:"Xóa kho",message:`Bạn muốn xóa kho "${u.name}"?`,danger:!0,confirmText:"Xóa kho"})&&t.mutateState(f=>{f.warehouses=f.warehouses.filter(b=>b.id!==c),t.pushAudit(f,"XÓA KHO","WAREHOUSE",u.code,`Xóa kho ${u.name}`)},"Đã xóa kho.")}})}function Wt(e,t){const o=h.escapeHTML,a=!!t,n=t||{code:"",name:"",address:"",manager:"",note:""};D.openModal({titleHTML:`${V.svg("warehouse",17)}<span>${a?`Chỉnh sửa Kho: ${o(n.name)}`:"Thêm Kho mới"}</span>`,bodyHTML:`
      <form class="form-grid" onsubmit="return false">
        <div class="field">
          <label class="field-label">Mã kho *</label>
          <input class="input mono" id="whf-code" value="${o(n.code)}" placeholder="VD: KHO-PHU" />
        </div>
        <div class="field">
          <label class="field-label">Tên kho *</label>
          <input class="input" id="whf-name" value="${o(n.name)}" placeholder="VD: Kho Phụ Tùng 2" />
        </div>
        <div class="field">
          <label class="field-label">Địa chỉ / Vị trí</label>
          <input class="input" id="whf-addr" value="${o(n.address||"")}" />
        </div>
        <div class="field">
          <label class="field-label">Thủ kho phụ trách</label>
          <input class="input" id="whf-mgr" value="${o(n.manager||"")}" />
        </div>
        <div class="field span-full">
          <label class="field-label">Ghi chú</label>
          <input class="input" id="whf-note" value="${o(n.note||"")}" />
        </div>
      </form>`,footerHTML:`
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="whf-cancel">Hủy</button>
        <button class="btn btn-primary" id="whf-save">${a?"Lưu thay đổi":"Thêm kho"}</button>
      </div>`,onMount(r,l){l.querySelector("#whf-cancel").onclick=D.closeModal,l.querySelector("#whf-save").onclick=()=>{const c=r.querySelector("#whf-code").value.trim(),u=r.querySelector("#whf-name").value.trim();if(!c||!u){D.toast("Vui lòng nhập Mã kho và Tên kho.","warning");return}if(e.state.warehouses.find(f=>f.id!==(t&&t.id)&&f.code.toUpperCase()===c.toUpperCase())){D.toast(`Mã kho "${c}" đã tồn tại.`,"error");return}const d={id:a?t.id:h.uid("wh"),code:c,name:u,address:r.querySelector("#whf-addr").value.trim(),manager:r.querySelector("#whf-mgr").value.trim(),note:r.querySelector("#whf-note").value.trim(),active:!0};D.closeModal(),e.mutateState(f=>{a?(f.warehouses=f.warehouses.map(b=>b.id===d.id?d:b),e.pushAudit(f,"CẬP NHẬT KHO","WAREHOUSE",d.code,`Cập nhật kho ${d.name}`)):(f.warehouses.push(d),e.pushAudit(f,"THÊM KHO","WAREHOUSE",d.code,`Thêm kho ${d.name}`))},a?"Đã cập nhật kho.":"Đã thêm kho mới.")}}})}function sa(e,t,o,a,n){const r=h.normalizeText(a.search||""),l=(o.partners||[]).filter(f=>!(a.partnerType!=="ALL"&&f.type!==a.partnerType||r&&!h.normalizeText(`${f.code} ${f.name} ${f.contactPerson||""} ${f.departmentOrAddress||""} ${f.phone||""}`).includes(r))),c=o.partners.filter(f=>f.type==="SUPPLIER").length,u=o.partners.filter(f=>f.type==="RECEIVER").length,y=D.paginate(l,a.partnerPage,30);a.partnerPage=y.page,e.innerHTML=`
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${V.svg("users",17)}<span>Đối tượng: Nhà cung cấp &amp; Bộ phận / Người nhận</span></h2>
        <button class="btn btn-primary btn-sm" id="btn-add-partner">${V.svg("plus",14)} Thêm đối tượng</button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="filter-pills" id="pt-filter-pills">
            <button class="pill-btn ${a.partnerType==="ALL"?"active":""}" data-pt="ALL">Tất cả (${o.partners.length})</button>
            <button class="pill-btn ${a.partnerType==="SUPPLIER"?"active":""}" data-pt="SUPPLIER">Nhà cung cấp (${c})</button>
            <button class="pill-btn ${a.partnerType==="RECEIVER"?"active":""}" data-pt="RECEIVER">Bộ phận / Người nhận (${u})</button>
          </div>
          <div class="search-wrap">
            ${V.svg("search",14)}
            <input class="input input-sm w-search-md" id="pt-search" placeholder="Tìm mã, tên, người liên hệ..." value="${n(a.search)}" />
          </div>
        </div>

        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th>Mã</th>
                <th>Phân loại</th>
                <th>Tên Nhà cung cấp / Bộ phận nhận</th>
                <th>Người liên hệ</th>
                <th>Điện thoại</th>
                <th>Địa chỉ / Phân xưởng</th>
                <th class="tc" style="width:86px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${l.length===0?'<tr><td colspan="8" class="tc muted empty-cell">Không có đối tượng phù hợp.</td></tr>':y.items.map((f,b)=>{const i=f.type==="SUPPLIER"?'<span class="badge badge-info">Nhà cung cấp</span>':'<span class="badge badge-success">Bộ phận / Người nhận</span>';return`
                    <tr>
                      <td class="tc muted tnum">${y.startIdx+b+1}</td>
                      <td class="mono fw-700">${n(f.code)}</td>
                      <td>${i}</td>
                      <td>
                        <div class="fw-600">${n(f.name)}</div>
                        ${f.note?`<div class="muted text-2xs">${n(f.note)}</div>`:""}
                      </td>
                      <td>${n(f.contactPerson||"—")}</td>
                      <td class="tnum">${n(f.phone||"—")}</td>
                      <td>${n(f.departmentOrAddress||"—")}</td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-edit-pt="${n(f.id)}">${V.svg("edit",13)}</button>
                          <button class="btn btn-xs btn-outline-danger" data-del-pt="${n(f.id)}">${V.svg("trash",13)}</button>
                        </div>
                      </td>
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>
        ${D.renderPagerHTML("pt-pager",y)}
      </div>
    </div>`,D.bindPager(e,"pt-pager",f=>{a.partnerPage=f,t.rerender()}),e.querySelectorAll("#pt-filter-pills [data-pt]").forEach(f=>{f.onclick=()=>{a.partnerType=f.getAttribute("data-pt"),a.partnerPage=1,t.rerender()}});const d=e.querySelector("#pt-search");d&&(d.oninput=()=>{a.search=d.value,a.partnerPage=1,t.rerenderKeepFocus("pt-search",d.selectionStart)}),e.querySelector("#btn-add-partner").onclick=()=>$e(t,null),e.querySelectorAll("[data-edit-pt]").forEach(f=>{f.onclick=()=>{const b=o.partners.find(i=>i.id===f.getAttribute("data-edit-pt"));b&&$e(t,b)}}),e.querySelectorAll("[data-del-pt]").forEach(f=>{f.onclick=async()=>{const b=f.getAttribute("data-del-pt"),i=o.partners.find(s=>s.id===b);if(!i)return;if((o.documents||[]).some(s=>s.supplierId===b||s.receiverId===b)){D.toast(`Không thể xóa [${i.name}] vì đã gắn trên chứng từ Nhập/Xuất.`,"error");return}await D.confirmDialog({title:"Xóa đối tượng",message:`Bạn muốn xóa "${i.name}"?`,danger:!0,confirmText:"Xóa"})&&t.mutateState(s=>{s.partners=s.partners.filter(I=>I.id!==b),t.pushAudit(s,"XÓA ĐỐI TƯỢNG","PARTNER",i.code,`Xóa đối tượng ${i.name}`)},"Đã xóa đối tượng.")}})}function $e(e,t){const o=h.escapeHTML,a=!!t,n=t||{code:"",type:"SUPPLIER",name:"",contactPerson:"",phone:"",departmentOrAddress:"",note:""};D.openModal({titleHTML:`${V.svg("users",17)}<span>${a?"Cập nhật Đối tượng":"Thêm Nhà cung cấp / Bộ phận nhận"}</span>`,bodyHTML:`
      <form class="form-grid" onsubmit="return false">
        <div class="field">
          <label class="field-label">Phân loại *</label>
          <select class="select" id="ptf-type">
            <option value="SUPPLIER" ${n.type==="SUPPLIER"?"selected":""}>Nhà cung cấp</option>
            <option value="RECEIVER" ${n.type==="RECEIVER"?"selected":""}>Bộ phận / Người nhận hàng</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label">Mã đối tượng *</label>
          <input class="input mono" id="ptf-code" value="${o(n.code)}" placeholder="VD: NCC-04 hoặc BP-SX2" />
        </div>
        <div class="field span-full">
          <label class="field-label">Tên Nhà cung cấp / Bộ phận / Người nhận *</label>
          <input class="input" id="ptf-name" value="${o(n.name)}" />
        </div>
        <div class="field">
          <label class="field-label">Người liên hệ</label>
          <input class="input" id="ptf-contact" value="${o(n.contactPerson||"")}" />
        </div>
        <div class="field">
          <label class="field-label">Điện thoại / Số nội bộ</label>
          <input class="input" id="ptf-phone" value="${o(n.phone||"")}" />
        </div>
        <div class="field span-full">
          <label class="field-label">Địa chỉ / Phân xưởng</label>
          <input class="input" id="ptf-addr" value="${o(n.departmentOrAddress||"")}" />
        </div>
        <div class="field span-full">
          <label class="field-label">Ghi chú</label>
          <input class="input" id="ptf-note" value="${o(n.note||"")}" />
        </div>
      </form>`,footerHTML:`
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="ptf-cancel">Hủy</button>
        <button class="btn btn-primary" id="ptf-save">${a?"Lưu thay đổi":"Thêm đối tượng"}</button>
      </div>`,onMount(r,l){l.querySelector("#ptf-cancel").onclick=D.closeModal,l.querySelector("#ptf-save").onclick=()=>{const c=r.querySelector("#ptf-code").value.trim(),u=r.querySelector("#ptf-name").value.trim();if(!c||!u){D.toast("Vui lòng nhập Mã và Tên đối tượng.","warning");return}const y={id:a?t.id:h.uid("pt"),type:r.querySelector("#ptf-type").value,code:c,name:u,contactPerson:r.querySelector("#ptf-contact").value.trim(),phone:r.querySelector("#ptf-phone").value.trim(),departmentOrAddress:r.querySelector("#ptf-addr").value.trim(),note:r.querySelector("#ptf-note").value.trim()};D.closeModal(),e.mutateState(d=>{a?(d.partners=d.partners.map(f=>f.id===y.id?y:f),e.pushAudit(d,"CẬP NHẬT ĐỐI TƯỢNG","PARTNER",y.code,`Cập nhật ${y.name}`)):(d.partners.push(y),e.pushAudit(d,"THÊM ĐỐI TƯỢNG","PARTNER",y.code,`Thêm ${y.name}`))},a?"Đã cập nhật đối tượng.":"Đã thêm đối tượng.")}}})}function ra(e,t,o,a,n){const r=o.warehouses||[];if(r.length===0){e.innerHTML='<div class="panel"><div class="panel-body tc muted empty-cell">Vui lòng tạo ít nhất 1 Kho hàng trước khi nhập số dư đầu kỳ.</div></div>';return}const l=a.opening||(a.opening={warehouseId:r[0].id,prodWhFilter:"MATCH_CUR",search:"",onlyNonZero:!1,page:1,draftByWh:{},hydratedTemp:!1});if(l.draftByWh||(l.draftByWh={}),l.prodWhFilter||(l.prodWhFilter="MATCH_CUR"),!l.hydratedTemp){const x=Yn();Object.keys(x).forEach(T=>{!l.draftByWh[T]&&r.some(O=>O.id===T)&&(l.draftByWh[T]={docDate:x[T].docDate||h.firstDayOfMonthISO(),lines:x[T].lines||{},dirty:!0})}),l.hydratedTemp=!0}r.some(x=>x.id===l.warehouseId)||(l.warehouseId=r[0].id);function c(x){if(l.draftByWh[x])return l.draftByWh[x];const T=(o.documents||[]).find(M=>M.type==="DK"&&M.status==="APPROVED"&&M.warehouseId===x),O={};return T&&Array.isArray(T.lines)&&T.lines.forEach(M=>{O[M.productId]={qty:Number(M.qty)||0,unitPrice:Number(M.unitPrice)||0,note:M.note||""}}),l.draftByWh[x]={docDate:T&&T.docDate?T.docDate:h.firstDayOfMonthISO(),lines:O,dirty:!1},l.draftByWh[x]}const u=c(l.warehouseId);function y(){return Object.keys(l.draftByWh).filter(x=>l.draftByWh[x]&&l.draftByWh[x].dirty&&r.some(T=>T.id===x))}const d={};r.forEach(x=>{d[x.id]=x});const f=r.map(x=>{const T=l.draftByWh[x.id]&&l.draftByWh[x.id].dirty;return`<option value="${n(x.id)}" ${l.warehouseId===x.id?"selected":""}>${n(x.name)}${T?" · (chưa lưu)":""}</option>`}).join(""),b=[`<option value="MATCH_CUR" ${l.prodWhFilter==="MATCH_CUR"?"selected":""}>Đúng kho / hãng đang chọn</option>`,`<option value="ALL" ${l.prodWhFilter==="ALL"?"selected":""}>Tất cả kho / hãng</option>`].concat(r.map(x=>`<option value="${n(x.id)}" ${l.prodWhFilter===x.id?"selected":""}>${n(x.name)}</option>`)).join(""),i=h.normalizeText(l.search||""),p=o.products||[];function v(){let x=0,T=0,O=0;return p.forEach(M=>{const K=u.lines[M.id];if(!K)return;const L=Number(K.qty)||0,F=Number(K.unitPrice)||0;L>0&&(x++,T=Math.round((T+L)*1e3)/1e3,O+=Math.round(L*F))}),{count:x,totalQty:T,totalVal:O}}const s=p.filter(x=>{const T=u.lines[x.id],O=T&&Number(T.qty)||0;if(l.onlyNonZero&&O<=0)return!1;if(l.prodWhFilter==="MATCH_CUR"){if(x.defaultWarehouseId!==l.warehouseId&&O<=0)return!1}else if(l.prodWhFilter!=="ALL"&&x.defaultWarehouseId!==l.prodWhFilter)return!1;if(i){const M=(d[x.defaultWarehouseId]||{}).name||"";if(!h.normalizeText(`${x.sku} ${x.name} ${x.altName||""} ${x.unit} ${M} ${x.locationShelf||""} ${x.locationBox||""}`).includes(i))return!1}return!0}),I=D.paginate(s,l.page,30);l.page=I.page;const $=v(),w=y(),k=w.length>1?`Lưu số dư đầu kỳ (${w.length} kho)`:"Lưu số dư đầu kỳ";e.innerHTML=`
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${V.svg("clipboardCheck",17)}<span>Bảng nhập Số dư đầu kỳ (${s.length}/${p.length})</span></h2>
        <div class="toolbar-group">
          <button class="btn btn-sm" id="ob-add-wh">${V.svg("warehouse",14)} Thêm kho mới</button>
          <button class="btn btn-sm" id="ob-add-product">${V.svg("plus",14)} Thêm mặt hàng</button>
          <button class="btn btn-primary btn-sm" id="ob-save-btn">${V.svg("check",14)} <span id="ob-save-label">${k}</span></button>
        </div>
      </div>
      <div class="panel-body">
        <div class="toolbar filter-surface">
          <div class="toolbar-group">
            <div class="field w-wh-field">
              <label class="field-label">Kho nhập số dư</label>
              <select class="select select-sm" id="ob-wh">${f}</select>
            </div>
            <div class="field w-wh-field">
              <label class="field-label">Phân loại kho / hãng</label>
              <select class="select select-sm" id="ob-prod-wh">${b}</select>
            </div>
            <div class="field w-date-field">
              <label class="field-label">Ngày chốt đầu kỳ</label>
              <input class="input input-sm" type="date" id="ob-date" value="${n(u.docDate)}" />
            </div>
            <div class="field w-search-field">
              <label class="field-label">Tìm mã / tên hàng</label>
              <div class="search-wrap">
                ${V.svg("search",14)}
                <input class="input input-sm" id="ob-search" placeholder="Mã, tên kỹ thuật, truyền thống..." value="${n(l.search)}" />
              </div>
            </div>
          </div>
          <div class="toolbar-group align-end">
            <label class="checkbox-label">
              <input type="checkbox" id="ob-nonzero" ${l.onlyNonZero?"checked":""} />
              <span>Chỉ hiện mã có SL &gt; 0</span>
            </label>
          </div>
        </div>

        <div class="toolbar toolbar-compact">
          <div class="toolbar-group text-sm" id="ob-summary">
            <span>Đã nhập: <strong class="tnum">${$.count}</strong> mã</span>
            <span>·</span>
            <span>Tổng SL: <strong class="tnum">${h.formatQty($.totalQty)}</strong></span>
            <span>·</span>
            <span>Tổng giá trị: <strong class="text-navy tnum">${h.formatMoney($.totalVal)} đ</strong></span>
          </div>
          <div id="ob-dirty-badge">
            ${w.length>0?`<span class="badge badge-warning">Chưa lưu (${w.length} kho — bấm Lưu 1 lần để lưu hết)</span>`:'<span class="badge badge-success">Đã đồng bộ sổ kho</span>'}
          </div>
        </div>

        <div class="table-wrap table-wrap-sticky">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="col-sticky-1 tc">STT</th>
                <th class="col-sticky-2 tl">Mã hàng</th>
                <th>Tên kỹ thuật</th>
                <th>Tên truyền thống</th>
                <th class="tc" style="width:62px">ĐVT</th>
                <th style="width:125px">Kho / Hãng</th>
                <th class="tr" style="width:108px">SL đầu kỳ</th>
                <th class="tr" style="width:128px">Đơn giá đầu kỳ</th>
                <th class="tr" style="width:122px">Thành tiền</th>
                <th style="width:145px">Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              ${p.length===0?'<tr><td colspan="10" class="tc muted empty-cell">Chưa có mặt hàng nào. Bấm <strong>+ Thêm mặt hàng</strong> ở trên để tạo hàng hóa trước.</td></tr>':s.length===0?'<tr><td colspan="10" class="tc muted empty-cell">Chưa có mặt hàng nào thuộc phân loại kho/hãng này. Đổi mục <strong>Phân loại kho / hãng → Tất cả kho / hãng</strong> hoặc bấm <strong>+ Thêm mặt hàng</strong>.</td></tr>':I.items.map((x,T)=>{const O=d[x.defaultWarehouseId],M=u.lines[x.id],K=M&&M.qty>0?M.qty:"",L=M?M.unitPrice:x.refImportPrice||0,F=M&&M.qty>0?Math.round((Number(M.qty)||0)*(Number(M.unitPrice)||0)):0,Y=M&&M.note||"";return`
                    <tr>
                      <td class="col-sticky-1 tc muted tnum">${I.startIdx+T+1}</td>
                      <td class="col-sticky-2 cell-truncate" title="${n(x.sku)}"><button class="sku-link mono" data-ob-stock="${n(x.id)}">${n(x.sku)}</button></td>
                      <td class="fw-600 cell-truncate col-w-tech" title="${n(x.name)}">${n(x.name)}</td>
                      <td class="cell-truncate col-w-alt" title="${n(x.altName||"")}">${x.altName?n(x.altName):'<span class="muted">—</span>'}</td>
                      <td class="tc">${n(x.unit)}</td>
                      <td class="cell-truncate" title="${n(O?O.name:"—")}">${n(O?O.name:"—")}</td>
                      <td>
                        <input class="input input-sm num ob-qty" type="number" min="0" step="any"
                          data-pid="${n(x.id)}" value="${K}" placeholder="0" />
                      </td>
                      <td>
                        <input class="input input-sm num ob-price" type="number" min="0" step="any"
                          data-pid="${n(x.id)}" value="${L||""}" placeholder="${x.refImportPrice||0}" />
                      </td>
                      <td class="tr fw-700" data-ob-total="${n(x.id)}">${h.formatMoney(F)}</td>
                      <td>
                        <input class="input input-sm ob-note" type="text"
                          data-pid="${n(x.id)}" value="${n(Y)}" placeholder="Ghi chú..." />
                      </td>
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>
        ${D.renderPagerHTML("ob-pager",I)}
      </div>
    </div>`;function m(){const x=v(),T=y(),O=e.querySelector("#ob-summary");O&&(O.innerHTML=`
        <span>Đã nhập: <strong class="tnum">${x.count}</strong> mã</span>
        <span>·</span>
        <span>Tổng SL: <strong class="tnum">${h.formatQty(x.totalQty)}</strong></span>
        <span>·</span>
        <span>Tổng giá trị: <strong class="text-navy tnum">${h.formatMoney(x.totalVal)} đ</strong></span>`);const M=e.querySelector("#ob-dirty-badge");M&&(M.innerHTML=T.length>0?`<span class="badge badge-warning">Chưa lưu (${T.length} kho — bấm Lưu 1 lần để lưu hết)</span>`:'<span class="badge badge-success">Đã đồng bộ sổ kho</span>');const K=e.querySelector("#ob-save-label");K&&(K.textContent=T.length>1?`Lưu số dư đầu kỳ (${T.length} kho)`:"Lưu số dư đầu kỳ"),Zn(l.draftByWh)}function g(x){if(!u.lines[x]){const T=p.find(O=>O.id===x);u.lines[x]={qty:0,unitPrice:T&&Number(T.refImportPrice)||0,note:""}}return u.lines[x]}e.querySelectorAll(".ob-qty").forEach(x=>{x.onfocus=()=>{typeof x.select=="function"&&x.select()},x.oninput=()=>{const T=x.getAttribute("data-pid"),O=g(T),M=Math.max(0,Number(x.value)||0);O.qty=M;const K=e.querySelector(`.ob-price[data-pid="${T}"]`);if(M>0&&!(Number(O.unitPrice)>0)&&K){const F=p.find(tt=>tt.id===T),Y=F&&Number(F.refImportPrice)||0;Y>0&&(O.unitPrice=Y,K.value=String(Y))}u.dirty=!0;const L=e.querySelector(`[data-ob-total="${T}"]`);L&&(L.textContent=h.formatMoney(Math.round(M*(Number(O.unitPrice)||0)))),m()}}),e.querySelectorAll(".ob-price").forEach(x=>{x.onfocus=()=>{typeof x.select=="function"&&x.select()},x.oninput=()=>{const T=x.getAttribute("data-pid"),O=g(T);O.unitPrice=Math.max(0,Number(x.value)||0),u.dirty=!0;const M=e.querySelector(`[data-ob-total="${T}"]`);M&&(M.textContent=h.formatMoney(Math.round((Number(O.qty)||0)*O.unitPrice))),m()}}),e.querySelectorAll(".ob-note").forEach(x=>{x.oninput=()=>{const T=x.getAttribute("data-pid"),O=g(T);O.note=x.value,u.dirty=!0,m()}}),D.bindPager(e,"ob-pager",x=>{l.page=x,t.rerender()});const S=e.querySelector("#ob-wh");S&&(S.onchange=()=>{l.warehouseId=S.value,l.page=1,t.rerender()});const H=e.querySelector("#ob-prod-wh");H&&(H.onchange=()=>{l.prodWhFilter=H.value,l.page=1,t.rerender()});const Q=e.querySelector("#ob-date");Q&&(Q.onchange=()=>{u.docDate=Q.value,u.dirty=!0,m()});const z=e.querySelector("#ob-search");z&&(z.oninput=()=>{l.search=z.value,l.page=1,t.rerenderKeepFocus("ob-search",z.selectionStart)});const P=e.querySelector("#ob-nonzero");P&&(P.onchange=()=>{l.onlyNonZero=P.checked,l.page=1,t.rerender()}),e.querySelector("#ob-add-wh").onclick=()=>Wt(t,null),e.querySelector("#ob-add-product").onclick=()=>Ft(t,null,l.warehouseId),e.querySelectorAll("[data-ob-stock]").forEach(x=>{x.onclick=()=>{t.openStockCard(x.getAttribute("data-ob-stock"),l.warehouseId)}}),e.querySelector("#ob-save-btn").onclick=()=>{const x=y(),T=x.length>0?x:[l.warehouseId],O={};T.forEach(L=>{const F=c(L);O[L]={docDate:F.docDate,lines:F.lines}});const M=JSON.parse(JSON.stringify(t.state)),K=Lt(M,O);if(!K.ok){D.toast(K.error,"error",5200);return}l.draftByWh={},Qe(),t.mutateState(L=>{const F=Lt(L,O);F.ok&&t.pushAudit(L,"SỐ DƯ ĐẦU KỲ","DK",T.length>1?`${T.length} KHO`:T[0],`Lưu số dư đầu kỳ (${F.whName}): ${F.count} mã, giá trị ${h.formatMoney(F.totalValue)} đ`)},K.whCount>1?`Đã lưu số dư đầu kỳ cho ${K.whCount} kho (${K.count} mã hàng).`:`Đã lưu số dư đầu kỳ (${K.count} mã hàng).`)}}const Be={render:ea,clearOpeningTempDraft:Qe,applyOpeningBalancesBatch:Lt,applyOpeningBalances:ta};function ia(e,t){const{state:o,ledger:a}=t,n=h.escapeHTML,r=t.viewState.dashboard||(t.viewState.dashboard={alertFilter:"ALL",warehouseId:"ALL",search:"",page:1}),l={};(o.warehouses||[]).forEach(P=>{l[P.id]=P});const c=(o.products||[]).length;let u=0,y=0;Object.keys(a.byProduct).forEach(P=>{u+=a.byProduct[P].value||0,y+=a.byProduct[P].qty||0});const d=h.todayISO().slice(0,7);let f=0,b=0;(o.documents||[]).forEach(P=>{P.status==="APPROVED"&&String(P.docDate||"").startsWith(d)&&(P.type==="PN"&&f++,P.type==="PX"&&b++)});const i=(o.products||[]).map(P=>{const x=G.getStockInfo(a,r.warehouseId,P.id),T=G.evaluateAlertStatus(P,x.qty,o.settings),O=l[P.defaultWarehouseId];return{product:P,qty:x.qty,alert:T,warehouseName:r.warehouseId==="ALL"?O?O.name:"—":(l[r.warehouseId]||{}).name||"—"}}),p=i.filter(P=>P.alert.code==="CRITICAL").length,v=i.filter(P=>P.alert.code==="LOW").length,s=i.filter(P=>P.alert.needsPurchase).length,I=i.filter(P=>P.alert.code==="SAFE").length,$=h.normalizeText(r.search||""),w=i.filter(P=>!(r.alertFilter==="NEED_BUY"&&!P.alert.needsPurchase||r.alertFilter==="CRITICAL"&&P.alert.code!=="CRITICAL"||r.alertFilter==="LOW"&&P.alert.code!=="LOW"||r.alertFilter==="SAFE"&&P.alert.code!=="SAFE"||$&&!h.normalizeText(`${P.product.sku} ${P.product.name} ${P.product.altName||""} ${P.product.locationShelf||""} ${P.product.locationBox||""}`).includes($))).sort((P,x)=>P.alert.priority!==x.alert.priority?P.alert.priority-x.alert.priority:P.qty-x.qty),k=['<option value="ALL">Tất cả kho</option>'].concat((o.warehouses||[]).map(P=>`<option value="${n(P.id)}" ${r.warehouseId===P.id?"selected":""}>${n(P.name)}</option>`)).join(""),m=D.paginate(w,r.page,25);r.page=m.page;const g=(o.documents||[]).slice().sort((P,x)=>(String(x.docDate||"")+String(x.createdAt||"")).localeCompare(String(P.docDate||"")+String(P.createdAt||""))).slice(0,5);e.innerHTML=`
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-top">
          <span>Tổng mã hàng</span>
          <span class="stat-icon stat-icon-brand">${V.svg("package",16)}</span>
        </div>
        <div class="stat-value">${h.formatMoney(c)}</div>
        <div class="stat-foot">Tổng tồn: ${h.formatQty(y)} đơn vị</div>
      </div>

      <div class="stat-card">
        <div class="stat-top">
          <span>Giá trị tồn kho</span>
          <span class="stat-icon stat-icon-emerald">${V.svg("barChart",16)}</span>
        </div>
        <div class="stat-value">${h.formatMoney(u)} đ</div>
        <div class="stat-foot">Theo giá bình quân gia quyền</div>
      </div>

      <div class="stat-card">
        <div class="stat-top">
          <span>Phiếu tháng ${d.slice(5,7)}</span>
          <span class="stat-icon stat-icon-navy">${V.svg("repeat",16)}</span>
        </div>
        <div class="stat-value">${f+b} phiếu</div>
        <div class="stat-foot">
          <strong class="text-success">${f} Nhập</strong> · <strong class="text-danger">${b} Xuất</strong>
        </div>
      </div>

      <div class="stat-card ${p>0?"stat-card-alert":""}">
        <div class="stat-top">
          <span>Cần nhập thêm</span>
          <span class="stat-icon stat-icon-danger">${V.svg("alert",16)}</span>
        </div>
        <div class="stat-value ${p>0?"text-danger":"text-success"}">${s} mã</div>
        <div class="stat-foot">
          <span class="badge badge-danger badge-compact">${p} Cần nhập</span>
          <span class="badge badge-warning badge-compact">${v} Sắp hết</span>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">
          ${V.svg("alert",17)}
          <span>Tồn kho &amp; Cảnh báo</span>
        </h2>
        <button class="btn btn-sm btn-primary" id="btn-quick-need-buy">${V.svg("plus",14)} Nhập bù tất cả mã thiếu</button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="filter-pills" id="dash-alert-pills">
            <button class="pill-btn ${r.alertFilter==="ALL"?"active":""}" data-filter="ALL">Tất cả (${i.length})</button>
            <button class="pill-btn ${r.alertFilter==="NEED_BUY"?"active":""}" data-filter="NEED_BUY">Cần mua (${s})</button>
            <button class="pill-btn pill-danger ${r.alertFilter==="CRITICAL"?"active":""}" data-filter="CRITICAL">Cần nhập (${p})</button>
            <button class="pill-btn pill-warning ${r.alertFilter==="LOW"?"active":""}" data-filter="LOW">Sắp hết (${v})</button>
            <button class="pill-btn pill-success ${r.alertFilter==="SAFE"?"active":""}" data-filter="SAFE">An toàn (${I})</button>
          </div>
          <div class="toolbar-group">
            <select class="select select-sm w-wh-select" id="dash-wh-select">${k}</select>
            <div class="search-wrap">
              ${V.svg("search",14)}
              <input class="input input-sm w-search-md" id="dash-search" placeholder="Tìm mã, tên kỹ thuật, truyền thống..." value="${n(r.search)}" />
            </div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th style="width:118px">Mã hàng</th>
                <th>Tên kỹ thuật</th>
                <th>Tên truyền thống</th>
                <th class="tc" style="width:62px">ĐVT</th>
                <th>Kho / Vị trí</th>
                <th class="tr" style="width:82px">Tồn</th>
                <th class="tc" style="width:96px">Trạng thái</th>
                <th class="tc" style="width:134px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${w.length===0?'<tr><td colspan="8" class="tc muted empty-cell">Không có mặt hàng nào.</td></tr>':m.items.map(P=>{const x=P.product,T=`${P.warehouseName} · ${h.formatLocation(x)}`,O=P.alert.code==="CRITICAL"?"text-danger":P.alert.code==="LOW"?"text-warning":"";return`
                    <tr class="${P.alert.rowClass}">
                      <td><button class="sku-link mono" data-stockcard="${n(x.id)}">${n(x.sku)}</button></td>
                      <td class="fw-600 cell-truncate col-w-tech" title="${n(x.name)}">${n(x.name)}</td>
                      <td class="cell-truncate col-w-alt" title="${n(x.altName||"")}">${x.altName?n(x.altName):'<span class="muted">—</span>'}</td>
                      <td class="tc">${n(x.unit)}</td>
                      <td class="cell-truncate col-w-loc" title="${n(T)}">${n(P.warehouseName)} · <span class="muted">${n(h.formatLocation(x))}</span></td>
                      <td class="tr fw-700 ${O}">${h.formatQty(P.qty)}</td>
                      <td class="tc"><span class="badge ${P.alert.badgeClass}">${n(P.alert.label)}</span></td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-stockcard="${n(x.id)}">Thẻ kho</button>
                          ${P.alert.needsPurchase?`<button class="btn btn-xs btn-primary" data-reorder="${n(x.id)}">+ Nhập</button>`:""}
                        </div>
                      </td>
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>
        ${D.renderPagerHTML("dash-pager",m)}
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">Phiếu gần đây</h2>
        <button class="btn btn-sm" id="btn-goto-nxt">Xem Báo cáo N - X - T</button>
      </div>
      <div class="panel-body">
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Số phiếu</th>
                <th>Loại</th>
                <th>Ngày</th>
                <th>Kho</th>
                <th class="tc">Trạng thái</th>
                <th class="tc" style="width:76px">Mở</th>
              </tr>
            </thead>
            <tbody>
              ${g.length===0?'<tr><td colspan="6" class="tc muted empty-cell">Chưa có chứng từ phát sinh.</td></tr>':g.map(P=>{const x={DK:"Số dư đầu kỳ",PN:"Phiếu Nhập",PX:"Phiếu Xuất",CK:"Chuyển Kho",KK:"Kiểm Kê"};let T=(l[P.warehouseId]||{}).name||"—";P.type==="CK"&&(T=`${(l[P.fromWarehouseId]||{}).name||"?"} → ${(l[P.toWarehouseId]||{}).name||"?"}`);const O=P.status==="APPROVED"?'<span class="badge badge-success">Đã duyệt</span>':P.status==="CANCELLED"?'<span class="badge badge-danger">Đã hủy</span>':'<span class="badge badge-neutral">Nháp</span>';return`
                    <tr>
                      <td class="fw-700 mono">${n(P.docNo)}</td>
                      <td>${n(x[P.type]||P.type)}</td>
                      <td class="tnum">${h.formatDateVN(P.docDate)}</td>
                      <td>${n(T)}</td>
                      <td class="tc">${O}</td>
                      <td class="tc"><button class="btn btn-xs" data-opendoc="${n(P.id)}" data-doctype="${n(P.type)}">Xem</button></td>
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>`,D.bindPager(e,"dash-pager",P=>{r.page=P,t.rerender()}),e.querySelectorAll("#dash-alert-pills [data-filter]").forEach(P=>{P.onclick=()=>{r.alertFilter=P.getAttribute("data-filter"),r.page=1,t.rerender()}});const S=e.querySelector("#dash-wh-select");S&&(S.onchange=()=>{r.warehouseId=S.value,r.page=1,t.rerender()});const H=e.querySelector("#dash-search");H&&(H.oninput=()=>{r.search=H.value,r.page=1,t.rerenderKeepFocus("dash-search",H.selectionStart)}),e.querySelectorAll("[data-stockcard]").forEach(P=>{P.onclick=()=>{t.openStockCard(P.getAttribute("data-stockcard"),r.warehouseId)}}),e.querySelectorAll("[data-reorder]").forEach(P=>{P.onclick=()=>{const x=P.getAttribute("data-reorder"),T=i.find(O=>O.product.id===x);T&&t.openQuickPNFromProducts([{product:T.product,suggestedQty:Math.max(1,T.alert.suggestedOrderQty)}])}});const Q=e.querySelector("#btn-quick-need-buy");Q&&(Q.onclick=()=>{const P=i.filter(x=>x.alert.needsPurchase).map(x=>({product:x.product,suggestedQty:Math.max(1,x.alert.suggestedOrderQty)}));if(P.length===0){D.toast("Tất cả mặt hàng đều đang đủ tồn.","success");return}t.openQuickPNFromProducts(P)}),e.querySelectorAll("[data-opendoc]").forEach(P=>{P.onclick=()=>{t.navigateAndOpenDoc(P.getAttribute("data-doctype"),P.getAttribute("data-opendoc"))}});const z=e.querySelector("#btn-goto-nxt");z&&(z.onclick=()=>{t.navigate("reports")})}const la={render:ia},qt="kho_erp_active_draft_";function ca(e){try{if(typeof localStorage>"u")return null;const t=localStorage.getItem(qt+e);return t?JSON.parse(t):null}catch{return null}}function da(e,t){try{if(typeof localStorage>"u")return;if(!(!!(t.note&&t.note.trim())||!!(t.warehouseName&&t.warehouseName.trim()&&!t.warehouseId)||!!(t.supplierName&&t.supplierName.trim()&&!t.supplierId)||!!(t.receiverName&&t.receiverName.trim()&&!t.receiverId)||(t.lines||[]).some(a=>a.productId||a.sku&&a.sku.trim()||a.name&&a.name.trim()||a.altName&&a.altName.trim()||Number(a.unitPrice)>0))){localStorage.removeItem(qt+e);return}localStorage.setItem(qt+e,JSON.stringify(t))}catch{}}function Pt(e){try{typeof localStorage<"u"&&localStorage.removeItem(qt+e)}catch{}}function ua(){["PN","PX","CK","KK"].forEach(Pt)}function ha(e){let t=0;return(e||[]).forEach(o=>{const a=/^MH-(\d+)$/i.exec(String(o.sku||"").trim());if(a){const n=parseInt(a[1],10);n>t&&(t=n)}}),`MH-${String(t+1).padStart(3,"0")}`}function pa(e){const t=String(e||"").trim();if(!t||t==="—")return{shelf:"",box:""};const o=t.indexOf("-");return o===-1?{shelf:t,box:""}:{shelf:t.slice(0,o).trim(),box:t.slice(o+1).trim()}}function Ve(e,t,o){const a=o||e.warehouses[0]&&e.warehouses[0].id||"",n=e.settings&&e.settings.defaultMinStock!==void 0?Number(e.settings.defaultMinStock):3,r=G.defaultThresholdsForMin(n),l=[];return{lines:t.map(u=>{if(u.productId)return u;const y=String(u.sku||"").trim(),d=String(u.name||"").trim(),f=String(u.altName||"").trim();if(!y&&!d&&!f)return u;let b=null;if(y&&(b=(e.products||[]).find(s=>String(s.sku||"").trim().toUpperCase()===y.toUpperCase())),!b&&d&&!y&&(b=(e.products||[]).find(s=>String(s.name||"").trim().toLowerCase()===d.toLowerCase())),b)return f&&!b.altName&&(b.altName=f),{...u,productId:b.id};const i=y||ha(e.products),p=pa(u.locationText),v={id:h.uid("pr"),sku:i,name:d||f||i,altName:f,unit:String(u.unit||"").trim()||"Cái",customThreshold:!1,minStock:r.minStock,warningStock:r.warningStock,criticalStock:r.criticalStock,defaultWarehouseId:u.warehouseId||a,locationShelf:p.shelf,locationBox:p.box,locationNote:"",refImportPrice:Math.max(0,Math.round(Number(u.unitPrice)||0)),note:""};return e.products.push(v),l.push(`${v.sku} (${v.name})`),{...u,productId:v.id,sku:v.sku,name:v.name,altName:v.altName,unit:v.unit}}),createdNames:l}}function ma(e){let t=0;return(e||[]).forEach(o=>{const a=/^KHO-(\d+)$/i.exec(String(o.code||"").trim());if(a){const n=parseInt(a[1],10);n>t&&(t=n)}}),`KHO-${String(Math.max(t+1,(e||[]).length+1)).padStart(2,"0")}`}function fa(e){let t=0;return(e||[]).forEach(o=>{const a=/^NCC-(\d+)$/i.exec(String(o.code||"").trim());if(a){const n=parseInt(a[1],10);n>t&&(t=n)}}),`NCC-${String(t+1).padStart(3,"0")}`}function Fe(e,t,o){const a=[],n=[];function r(b,i){const p=String(i||"").trim();if(b&&!p){const v=(e.warehouses||[]).find(s=>s.id===b);if(v)return v.id}if(p){const v=h.normalizeText(p),s=(e.warehouses||[]).find($=>h.normalizeText($.name)===v||h.normalizeText($.code)===v);if(s)return s.id;const I={id:h.uid("wh"),code:ma(e.warehouses),name:p,address:"",manager:"",note:"",active:!0};return e.warehouses.push(I),a.push(I.name),I.id}return b||""}function l(b,i){const p=String(i||"").trim();if(!p)return b||"";const v=h.normalizeText(p),s=(e.partners||[]).find($=>$.type==="SUPPLIER"&&(h.normalizeText($.name)===v||h.normalizeText($.code)===v));if(s)return s.id;const I={id:h.uid("pt"),type:"SUPPLIER",code:fa(e.partners),name:p,phone:"",departmentOrAddress:"",contactPerson:"",note:""};return e.partners.push(I),n.push(I.name),I.id}const c=r(t.warehouseId,t.warehouseName),u=l(t.supplierId,t.supplierName),y=o.map(b=>{const i=r(b.warehouseId,b.warehouseName)||c,p={...b,warehouseId:i};return delete p.warehouseName,p}),d=Ve(e,y,c),f={...t,warehouseId:c,supplierId:u,lines:d.lines};return delete f.warehouseName,delete f.supplierName,{doc:f,lines:d.lines,createdNames:d.createdNames,createdWarehouses:a,createdSuppliers:n}}function ga(e){let t=0;return(e||[]).forEach(o=>{const a=/^BP-(\d+)$/i.exec(String(o.code||"").trim());if(a){const n=parseInt(a[1],10);n>t&&(t=n)}}),`BP-${String(t+1).padStart(3,"0")}`}function We(e,t){const o=[],a=String(t.receiverName||"").trim();let n=t.receiverId||"";if(a){const l=h.normalizeText(a),c=(e.partners||[]).find(u=>u.type==="RECEIVER"&&(h.normalizeText(u.name)===l||h.normalizeText(u.code)===l));if(c)n=c.id;else{const u={id:h.uid("pt"),type:"RECEIVER",code:ga(e.partners),name:a,phone:"",departmentOrAddress:"",contactPerson:"",note:""};e.partners.push(u),o.push(u.name),n=u.id}}const r={...t,receiverId:n};return delete r.receiverName,{doc:r,createdReceivers:o}}const Dt={PN:{title:"Quản lý Phiếu Nhập (PN)",singular:"Phiếu Nhập",prefix:"PN",icon:"arrowDownLeft"},PX:{title:"Quản lý Phiếu Xuất (PX)",singular:"Phiếu Xuất",prefix:"PX",icon:"arrowUpRight"},CK:{title:"Chuyển kho nội bộ (CK)",singular:"Phiếu Chuyển Kho",prefix:"CK",icon:"repeat"},KK:{title:"Kiểm kê & Điều chỉnh kho (KK)",singular:"Phiếu Kiểm Kê",prefix:"KK",icon:"clipboardCheck"}};function Re(e){return e==="APPROVED"?`<span class="badge badge-success">${V.svg("lock",11)} Đã duyệt</span>`:e==="CANCELLED"?'<span class="badge badge-danger">Đã hủy</span>':'<span class="badge badge-neutral">Nháp</span>'}function ya(e,t){const o=t.viewState.ops||(t.viewState.ops={tab:"CK"}),a=o.tab==="KK"?"KK":"CK";e.innerHTML=`
    <div class="subtabs" id="ops-subtabs">
      <button class="subtab-btn ${a==="CK"?"active":""}" data-otab="CK">Chuyển kho nội bộ</button>
      <button class="subtab-btn ${a==="KK"?"active":""}" data-otab="KK">Kiểm kê &amp; Điều chỉnh</button>
    </div>
    <div id="ops-tab-body"></div>`,e.querySelectorAll("#ops-subtabs [data-otab]").forEach(n=>{n.onclick=()=>{o.tab=n.getAttribute("data-otab"),t.rerender()}}),Ue(e.querySelector("#ops-tab-body"),t,a)}function Ue(e,t,o){if(o==="audit"){Jt(e,t);return}const{state:a}=t,n=h.escapeHTML,r=Dt[o]||Dt.PN,l=`doc_${o}`,c=t.viewState[l]||(t.viewState[l]={status:"ALL",warehouseId:"ALL",search:"",page:1}),u={};(a.warehouses||[]).forEach(m=>{u[m.id]=m});const y={};(a.partners||[]).forEach(m=>{y[m.id]=m});const d=(a.documents||[]).filter(m=>m.type===o),f=h.normalizeText(c.search||""),b=d.filter(m=>{if(c.status!=="ALL"&&m.status!==c.status)return!1;if(c.warehouseId!=="ALL"){if(o==="CK"){if(m.fromWarehouseId!==c.warehouseId&&m.toWarehouseId!==c.warehouseId)return!1}else if(o==="PN"){const g=m.warehouseId===c.warehouseId,S=(m.lines||[]).some(H=>(H.warehouseId||m.warehouseId)===c.warehouseId);if(!g&&!S)return!1}else if(m.warehouseId!==c.warehouseId)return!1}if(f){const g=m.supplierId?(y[m.supplierId]||{}).name||"":(y[m.receiverId]||{}).name||"";if(!h.normalizeText(`${m.docNo} ${m.note||""} ${g} ${m.reason||""} ${m.adjustmentDocNo||""}`).includes(f))return!1}return!0}).sort((m,g)=>{const S=String(m.docDate||"")+String(m.createdAt||"");return(String(g.docDate||"")+String(g.createdAt||"")).localeCompare(S)}),i=d.filter(m=>m.status==="DRAFT").length,p=d.filter(m=>m.status==="APPROVED").length,v=d.filter(m=>m.status==="CANCELLED").length,s=['<option value="ALL">Tất cả các kho</option>'].concat((a.warehouses||[]).map(m=>`<option value="${n(m.id)}" ${c.warehouseId===m.id?"selected":""}>${n(m.name)}</option>`)).join(""),I=D.paginate(b,c.page,30);c.page=I.page;function $(m){return(m.lines||[]).reduce((g,S)=>m.type==="KK"?g+Math.abs(Number(S.diffValue)||0):g+Math.round((Number(S.qty)||0)*(Number(S.unitPrice)||0)),0)}e.innerHTML=`
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${V.svg(r.icon,17)}<span>${n(r.title)}</span></h2>
        <button class="btn btn-primary btn-sm" id="btn-create-doc">${V.svg("plus",14)} Tạo ${n(r.singular)} mới</button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="filter-pills" id="doc-status-pills">
            <button class="pill-btn ${c.status==="ALL"?"active":""}" data-st="ALL">Tất cả (${d.length})</button>
            <button class="pill-btn ${c.status==="DRAFT"?"active":""}" data-st="DRAFT">Nháp (${i})</button>
            <button class="pill-btn pill-success ${c.status==="APPROVED"?"active":""}" data-st="APPROVED">Đã duyệt (${p})</button>
            <button class="pill-btn pill-danger ${c.status==="CANCELLED"?"active":""}" data-st="CANCELLED">Đã hủy (${v})</button>
          </div>
          <div class="toolbar-group">
            <select class="select select-sm w-wh-filter" id="doc-wh-filter">${s}</select>
            <div class="search-wrap">
              ${V.svg("search",14)}
              <input class="input input-sm w-search-md" id="doc-search" placeholder="Tìm số phiếu, đối tượng, ghi chú..." value="${n(c.search)}" />
            </div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Số phiếu</th>
                <th>Ngày CT</th>
                ${o==="PN"?"<th>Nhà cung cấp</th><th>Kho nhập</th>":""}
                ${o==="PX"?"<th>Bộ phận / Người nhận</th><th>Kho xuất</th><th>Lý do xuất</th>":""}
                ${o==="CK"?"<th>Kho xuất → Kho nhận</th>":""}
                ${o==="KK"?"<th>Kho kiểm kê</th><th>Phiếu ĐC</th><th>Người kiểm kê</th>":""}
                <th class="tc">Số dòng</th>
                <th class="tr">${o==="KK"?"Giá trị lệch":"Tổng tiền"}</th>
                <th class="tc">Trạng thái</th>
                <th>Ghi chú</th>
                <th class="tc" style="width:180px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${b.length===0?`<tr><td colspan="${o==="CK"?8:o==="PN"?9:10}" class="tc muted empty-cell">Chưa có chứng từ nào khớp điều kiện.</td></tr>`:I.items.map(m=>{const g=$(m);let S="";if(o==="PN"){const H=y[m.supplierId],Q=u[m.warehouseId];S=`<td>${n(H?H.name:"—")}</td><td>${n(Q?Q.name:"—")}</td>`}else if(o==="PX"){const H=y[m.receiverId],Q=u[m.warehouseId];S=`<td>${n(H?H.name:"—")}</td><td>${n(Q?Q.name:"—")}</td><td>${n(m.reason||"—")}</td>`}else if(o==="CK"){const H=u[m.fromWarehouseId],Q=u[m.toWarehouseId];S=`<td><strong>${n(H?H.name:"?")}</strong> → <strong>${n(Q?Q.name:"?")}</strong></td>`}else if(o==="KK"){const H=u[m.warehouseId];S=`<td>${n(H?H.name:"—")}</td><td class="mono">${n(m.adjustmentDocNo||"—")}</td><td>${n(m.auditor||m.createdBy||"—")}</td>`}return`
                    <tr class="${m.status==="CANCELLED"?"row-cancelled":""}">
                      <td class="mono fw-700">${n(m.docNo)}</td>
                      <td class="tnum">${h.formatDateVN(m.docDate)}</td>
                      ${S}
                      <td class="tc tnum">${(m.lines||[]).length}</td>
                      <td class="tr fw-700">${h.formatMoney(g)} đ</td>
                      <td class="tc">${Re(m.status)}</td>
                      <td>
                        <div>${n(m.note||"—")}</div>
                        ${m.cancelReason?`<div class="text-danger text-2xs">Lý do hủy: ${n(m.cancelReason)}</div>`:""}
                      </td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-open-doc="${n(m.id)}">${m.status==="DRAFT"?`${V.svg("edit",13)} Sửa`:`${V.svg("eye",13)} Xem`}</button>
                          <button class="btn btn-xs" data-print-doc="${n(m.id)}" title="In phiếu A4/A5">${V.svg("printer",13)}</button>
                          ${m.status==="APPROVED"?`<button class="btn btn-xs btn-outline-danger" data-cancel-doc="${n(m.id)}" title="Hủy phiếu & hoàn tồn">Hủy phiếu</button>`:m.status==="DRAFT"?`<button class="btn btn-xs btn-outline-danger" data-del-doc="${n(m.id)}" title="Xóa nháp">${V.svg("trash",13)}</button>`:""}
                        </div>
                      </td>
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>
        ${D.renderPagerHTML("doc-pager",I)}
      </div>
    </div>`,D.bindPager(e,"doc-pager",m=>{c.page=m,t.rerender()}),e.querySelectorAll("#doc-status-pills [data-st]").forEach(m=>{m.onclick=()=>{c.status=m.getAttribute("data-st"),c.page=1,t.rerender()}});const w=e.querySelector("#doc-wh-filter");w&&(w.onchange=()=>{c.warehouseId=w.value,c.page=1,t.rerender()});const k=e.querySelector("#doc-search");k&&(k.oninput=()=>{c.search=k.value,c.page=1,t.rerenderKeepFocus("doc-search",k.selectionStart)}),e.querySelector("#btn-create-doc").onclick=()=>Nt(t,o,null),e.querySelectorAll("[data-open-doc]").forEach(m=>{m.onclick=()=>{const g=a.documents.find(S=>S.id===m.getAttribute("data-open-doc"));g&&Nt(t,g.type,g)}}),e.querySelectorAll("[data-print-doc]").forEach(m=>{m.onclick=()=>{const g=a.documents.find(S=>S.id===m.getAttribute("data-print-doc"));g&&D.openPrintModal(g,a,S=>{t.mutateState(H=>{H.settings.paperSize=S},null,!0)})}}),e.querySelectorAll("[data-del-doc]").forEach(m=>{m.onclick=async()=>{const g=m.getAttribute("data-del-doc"),S=a.documents.find(Q=>Q.id===g);!S||S.status!=="DRAFT"||!await D.confirmDialog({title:"Xóa phiếu nháp",message:`Xóa vĩnh viễn phiếu nháp ${S.docNo}?`,danger:!0,confirmText:"Xóa nháp"})||t.mutateState(Q=>{Q.documents=Q.documents.filter(z=>z.id!==g),t.pushAudit(Q,"XÓA NHÁP",S.type,S.docNo,`Xóa phiếu nháp ${S.docNo}`)},`Đã xóa phiếu nháp ${S.docNo}.`)}}),e.querySelectorAll("[data-cancel-doc]").forEach(m=>{m.onclick=()=>{const g=a.documents.find(S=>S.id===m.getAttribute("data-cancel-doc"));g&&Xe(t,g)}})}async function Xe(e,t){const o=await D.confirmDialog({title:`Hủy chứng từ ${t.docNo}`,message:"Phiếu đã duyệt đang khóa dữ liệu. Khi bấm Hủy phiếu, hệ thống sẽ kiểm tra tính toàn vẹn và tự động hoàn lại tồn kho tương ứng.",inputLabel:"Lý do hủy phiếu *",inputPlaceholder:"VD: Nhập nhầm đơn giá / Khách trả lại / Lập lại phiếu mới...",required:!0,danger:!0,confirmText:"Xác nhận Hủy phiếu"});if(!o)return;const a=G.validateDocumentMutation(e.state,t,"CANCELLED");if(!a.ok){D.toast(a.error,"error");return}D.closeModal(),e.mutateState(n=>{n.documents=n.documents.map(r=>r.id!==t.id?r:{...r,status:"CANCELLED",cancelledAt:new Date().toISOString(),cancelledBy:n.settings.currentOperator,cancelReason:o}),e.pushAudit(n,"HỦY PHIẾU",t.type,t.docNo,`Hủy phiếu ${t.docNo} (hoàn tồn kho). Lý do: ${o}`)},`Đã hủy phiếu ${t.docNo} và tự động hoàn lại tồn kho.`)}function Nt(e,t,o,a){const n=h.escapeHTML,{state:r}=e,l=Dt[t]||Dt.PN,c=h.todayISO(),u=!o,y={};(r.products||[]).forEach(T=>{y[T.id]=T});const d=r.warehouses||[],f=d[0]&&d[0].id||"",b=d[1]&&d[1].id||f,i=(r.partners||[]).filter(T=>T.type==="SUPPLIER"),p=(r.partners||[]).filter(T=>T.type==="RECEIVER");function v(T,O,M){return T==="PN"?{id:h.uid("ln"),productId:"",sku:"",name:"",altName:"",unit:"",qty:1,unitPrice:0,total:0,note:"",warehouseId:O||f,warehouseName:M||"",locationText:""}:T==="PX"?{id:h.uid("ln"),productId:"",qty:1,unitPrice:0,manualPrice:!1,total:0,note:""}:T==="CK"?{id:h.uid("ln"),productId:"",qty:1,unitPrice:0,total:0,toLocationText:"",note:""}:{id:h.uid("ln"),productId:"",systemQty:0,actualQty:0,diffQty:0,unitPrice:0,diffValue:0,note:""}}let s,I=!1;if(o)s=JSON.parse(JSON.stringify(o));else{const T=(r.documents||[]).filter(M=>M.type===t),O=!a||a.length===0?ca(t):null;if(O&&Array.isArray(O.lines)){s=O;const M=L=>d.some(F=>F.id===L);s.warehouseId&&!M(s.warehouseId)&&(s.warehouseId=f),!s.warehouseId&&!s.warehouseName&&(s.warehouseId=f),s.fromWarehouseId&&!M(s.fromWarehouseId)&&(s.fromWarehouseId=f),s.toWarehouseId&&!M(s.toWarehouseId)&&(s.toWarehouseId=b),s.supplierId&&!i.some(L=>L.id===s.supplierId)&&(s.supplierId=""),s.receiverId&&!p.some(L=>L.id===s.receiverId)&&(s.receiverId=""),s.lines=s.lines.map(L=>{const F={...L};return F.warehouseId&&!M(F.warehouseId)&&(F.warehouseId=s.warehouseId),F.productId&&!y[F.productId]&&(F.productId=""),F});const K=T.some(L=>L.docNo===s.docNo&&L.status!=="CANCELLED");(!s.docNo||K)&&(s.docNo=h.generateDocNo(l.prefix,s.docDate||c,T)),I=!0}else s={id:h.uid("doc"),type:t,docNo:h.generateDocNo(l.prefix,c,T),docDate:c,status:"DRAFT",warehouseId:f,fromWarehouseId:f,toWarehouseId:b,supplierId:i[0]&&i[0].id||"",receiverId:p[0]&&p[0].id||"",reason:"Dùng nội bộ",auditor:r.settings&&r.settings.currentOperator||"",note:"",createdBy:r.settings&&r.settings.currentOperator||"",createdAt:new Date().toISOString(),lines:Array.isArray(a)&&a.length>0?a:[]};s.lines.length===0&&t!=="KK"&&s.lines.push(v(t,s.warehouseId,s.warehouseName))}let $=!u;const w=s.status!=="DRAFT";function k(){u&&!w&&da(t,s)}function m(){return G.replayLedger(r,{maxDate:s.docDate||c})}function g(){if(t==="KK"){let O=0,M=0;return s.lines.forEach(K=>{const L=Number(K.diffQty)||0;L>0&&(O+=L),L<0&&(M+=Math.abs(L))}),`Chênh lệch: <strong class="text-success tnum">+${h.formatQty(O)} thừa</strong> · <strong class="text-danger tnum">-${h.formatQty(M)} thiếu</strong>`}const T=s.lines.reduce((O,M)=>O+Math.round((Number(M.qty)||0)*(Number(M.unitPrice)||0)),0);return`Tổng thành tiền: <strong class="voucher-total-val tnum">${h.formatMoney(T)} đ</strong> <span class="muted">(${n(h.numberToVietnameseWords(T))})</span>`}function S(){const T=L=>d.map(F=>`<option value="${n(F.id)}" ${L===F.id?"selected":""}>${n(F.name)}</option>`).join(""),M=["Dùng nội bộ","Xuất bán","Xuất hủy","Xuất bảo hành","Khác"].map(L=>`<option value="${n(L)}" ${s.reason===L?"selected":""}>${n(L)}</option>`).join("");let K="";if(t==="PN"){const L=i.find(et=>et.id===s.supplierId),F=s.supplierName!==void 0?s.supplierName:L?L.name:"",Y=d.find(et=>et.id===s.warehouseId),tt=s.warehouseName!==void 0?s.warehouseName:Y?Y.name:"";K=`
        <div class="field">
          <label class="field-label">Nhà cung cấp</label>
          <input class="input" id="df-supplier-input" value="${n(F)}" placeholder="Chọn hoặc gõ tên NCC mới..." ${w?"disabled":""} />
        </div>
        <div class="field">
          <label class="field-label">Kho nhập chính *</label>
          <input class="input" id="df-wh-input" value="${n(tt)}" placeholder="Chọn kho hoặc gõ tên kho mới..." ${w?"disabled":""} />
        </div>`}else if(t==="PX"){const L=p.find(Y=>Y.id===s.receiverId),F=s.receiverName!==void 0?s.receiverName:L?L.name:"";K=`
        <div class="field">
          <label class="field-label">Kho xuất *</label>
          <select class="select" id="df-wh" ${w?"disabled":""}>${T(s.warehouseId)}</select>
        </div>
        <div class="field">
          <label class="field-label">Người / Bộ phận nhận</label>
          <input class="input" id="df-receiver-input" value="${n(F)}" placeholder="Chọn hoặc gõ tên người nhận..." ${w?"disabled":""} />
        </div>
        <div class="field">
          <label class="field-label">Lý do xuất</label>
          <select class="select" id="df-reason" ${w?"disabled":""}>${M}</select>
        </div>`}else t==="CK"?K=`
        <div class="field">
          <label class="field-label">Kho xuất chuyển đi *</label>
          <select class="select" id="df-from-wh" ${w?"disabled":""}>${T(s.fromWarehouseId)}</select>
        </div>
        <div class="field">
          <label class="field-label">Kho nhận chuyển đến *</label>
          <select class="select" id="df-to-wh" ${w?"disabled":""}>${T(s.toWarehouseId)}</select>
        </div>`:t==="KK"&&(K=`
        <div class="field">
          <label class="field-label">Kho kiểm kê *</label>
          <select class="select" id="df-wh" ${w?"disabled":""}>${T(s.warehouseId)}</select>
        </div>
        <div class="field">
          <label class="field-label">Người kiểm kê</label>
          <input class="input" id="df-auditor" value="${n(s.auditor||"")}" ${w?"disabled":""} />
        </div>
        ${s.adjustmentDocNo?`
          <div class="field">
            <label class="field-label">Số phiếu điều chỉnh đã sinh</label>
            <input class="input mono fw-700" value="${n(s.adjustmentDocNo)}" disabled />
          </div>`:""}`);return`
      ${s.status==="APPROVED"?`
        <div class="alert-banner alert-info">
          ${V.svg("lock",16)}
          <div><strong>Đã duyệt &amp; khóa sửa.</strong> Muốn điều chỉnh, bấm <strong>Hủy phiếu</strong> để hoàn tồn hoặc tạo phiếu mới.</div>
        </div>`:""}
      ${s.status==="CANCELLED"?`
        <div class="alert-banner alert-danger">
          ${V.svg("alert",16)}
          <div><strong>Phiếu đã hủy:</strong> ${n(s.cancelReason||"—")} (${h.formatDateTimeVN(s.cancelledAt)})</div>
        </div>`:""}

      <div class="form-grid-4 mb-md">
        <div class="field">
          <label class="field-label">Số phiếu *</label>
          <input class="input mono fw-700" id="df-docno" value="${n(s.docNo)}" ${w?"disabled":""} />
        </div>
        <div class="field">
          <label class="field-label">Ngày chứng từ *</label>
          <input class="input" type="date" id="df-date" value="${n(s.docDate)}" ${w?"disabled":""} />
        </div>
        ${K}
        <div class="field ${t==="PX"?"span-3":"span-full"}">
          <label class="field-label">Ghi chú chung</label>
          <input class="input" id="df-note" value="${n(s.note||"")}" placeholder="Diễn giải nội dung chứng từ..." ${w?"disabled":""} />
        </div>
      </div>`}function H(){const T=m(),O={};return s.lines.forEach(M=>{M.productId&&(O[M.productId]=(O[M.productId]||0)+(Number(M.qty)||0))}),t==="PN"?`
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:36px">STT</th>
                <th style="min-width:115px">Mã hàng</th>
                <th style="min-width:140px">Tên kỹ thuật</th>
                <th style="min-width:130px">Tên truyền thống</th>
                <th class="tc" style="width:78px">ĐVT</th>
                <th class="tr" style="width:72px">SL</th>
                <th class="tr" style="width:104px">Đơn giá nhập</th>
                <th class="tr" style="width:100px">Thành tiền</th>
                <th style="min-width:95px">Ghi chú</th>
                <th style="min-width:118px">Kho</th>
                <th style="min-width:90px">Vị trí (Kệ/Hộp)</th>
                ${w?"":'<th class="tc" style="width:36px"></th>'}
              </tr>
            </thead>
            <tbody>
              ${s.lines.map((M,K)=>{const L=y[M.productId],F=Math.round((Number(M.qty)||0)*(Number(M.unitPrice)||0)),Y=L?L.sku:M.sku||"",tt=L?L.name:M.name||"",et=L?L.altName||"":M.altName||"",ht=L?L.unit:M.unit||"",ot=M.locationText||(L?h.formatLocation(L):""),lt=M.warehouseName!==void 0&&M.warehouseName!==""?M.warehouseName:(d.find(vt=>vt.id===(M.warehouseId||s.warehouseId))||{}).name||s.warehouseName||"";return`
                    <tr data-line-idx="${K}">
                      <td class="tc muted tnum">${K+1}</td>
                      <td>
                        <input class="input input-sm mono ln-sku-input" data-idx="${K}" value="${n(Y)}" placeholder="Mã (hoặc bỏ trống)..." ${w?"disabled":""} />
                      </td>
                      <td>
                        <input class="input input-sm fw-600 ln-name" data-idx="${K}" value="${n(tt)}" placeholder="Tên kỹ thuật..." ${w?"disabled":L?'readonly title="Tên theo danh mục"':""} />
                      </td>
                      <td>
                        <input class="input input-sm ln-altname" data-idx="${K}" value="${n(et)}" placeholder="Tên gọi khác..." ${w?"disabled":L?'readonly title="Tên truyền thống theo danh mục"':""} />
                      </td>
                      <td>
                        <input class="input input-sm tc ln-unit" data-idx="${K}" value="${n(ht)}" placeholder="ĐVT..." autocomplete="off" ${w?"disabled":L?'readonly title="ĐVT theo danh mục"':""} />
                      </td>
                      <td>
                        <input class="input input-sm num ln-qty" type="number" min="0" step="any" data-idx="${K}" value="${M.qty}" ${w?"disabled":""} />
                      </td>
                      <td>
                        <input class="input input-sm num ln-price" type="number" min="0" step="any" data-idx="${K}" value="${M.unitPrice}" ${w?"disabled":""} />
                      </td>
                      <td class="tr fw-700 ln-total" data-idx="${K}">${h.formatMoney(F)}</td>
                      <td>
                        <input class="input input-sm ln-note" data-idx="${K}" value="${n(M.note||"")}" placeholder="Ghi chú..." ${w?"disabled":""} />
                      </td>
                      <td>
                        <input class="input input-sm ln-wh-input" data-idx="${K}" value="${n(lt)}" placeholder="Chọn hoặc gõ kho mới..." ${w?"disabled":""} />
                      </td>
                      <td>
                        <input class="input input-sm ln-loc" data-idx="${K}" value="${n(ot==="—"?"":ot)}" placeholder="Kệ - Hộp" ${w?"disabled":""} />
                      </td>
                      ${w?"":`<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${K}" title="Xóa dòng">${V.svg("x",13)}</button></td>`}
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>`:t==="PX"?`
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th style="min-width:160px">Mã hàng</th>
                <th style="min-width:170px">Tên kỹ thuật</th>
                <th style="min-width:140px">Tên truyền thống</th>
                <th class="tc" style="width:74px">ĐVT</th>
                <th class="tr" style="width:115px">SL</th>
                <th class="tr" style="width:160px">Đơn giá xuất</th>
                <th class="tr" style="width:130px">Thành tiền</th>
                ${w?"":'<th class="tc" style="width:42px"></th>'}
              </tr>
            </thead>
            <tbody>
              ${s.lines.map((M,K)=>{const L=y[M.productId],F=L?G.getStockInfo(T,s.warehouseId,L.id):{qty:0,avgCost:0},Y=L&&O[L.id]||0,tt=!w&&L&&Y>F.qty+1e-6,et=Math.round((Number(M.qty)||0)*(Number(M.unitPrice)||0));return`
                    <tr data-line-idx="${K}" class="${tt?"row-danger":""}">
                      <td class="tc muted tnum">${K+1}</td>
                      <td>
                        <input class="input input-sm mono ln-sku-input" data-idx="${K}" value="${n(L?L.sku:"")}" placeholder="Gõ mã/tên..." ${w?"disabled":""} />
                        ${L?`<div class="line-stock-hint ${F.qty<=0?"text-danger":"text-brand"}">Tồn: <strong class="tnum">${h.formatQty(F.qty)}</strong> · BQGQ: <span class="tnum">${h.formatMoney(F.avgCost)}</span></div>`:""}
                      </td>
                      <td>
                        <div class="fw-600">${n(L?L.name:"— Chọn mã hàng —")}</div>
                      </td>
                      <td>
                        <div>${L&&L.altName?n(L.altName):'<span class="muted">—</span>'}</div>
                      </td>
                      <td class="tc">${n(L?L.unit:"—")}</td>
                      <td>
                        <input class="input input-sm num ln-qty ${tt?"input-error":""}" type="number" min="0" step="any" data-idx="${K}" value="${M.qty}" ${w?"disabled":""} />
                        <div class="ln-stock-err" data-idx="${K}">
                          ${tt?`Vượt tồn (${h.formatQty(F.qty)})`:""}
                        </div>
                      </td>
                      <td>
                        <input class="input input-sm num ln-price" type="number" min="0" step="any" data-idx="${K}" value="${M.unitPrice}" ${w||!M.manualPrice?"disabled":""} />
                        ${w?"":`
                          <label class="manual-price-toggle">
                            <input type="checkbox" class="ln-manual-price" data-idx="${K}" ${M.manualPrice?"checked":""} />
                            <span>${M.manualPrice?"Đang sửa tay":"Sửa giá tay"}</span>
                          </label>`}
                      </td>
                      <td class="tr fw-700 ln-total" data-idx="${K}">${h.formatMoney(et)}</td>
                      ${w?"":`<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${K}" title="Xóa dòng">${V.svg("x",13)}</button></td>`}
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>`:t==="CK"?`
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th style="min-width:170px">Mã hàng</th>
                <th>Tên hàng</th>
                <th class="tc" style="width:70px">ĐVT</th>
                <th class="tr" style="width:120px">SL chuyển</th>
                <th class="tr" style="width:120px">Đơn giá BQGQ</th>
                <th class="tr" style="width:125px">Thành tiền</th>
                <th>Ghi chú / Vị trí mới</th>
                ${w?"":'<th class="tc" style="width:42px"></th>'}
              </tr>
            </thead>
            <tbody>
              ${s.lines.map((M,K)=>{const L=y[M.productId],F=L?G.getStockInfo(T,s.fromWarehouseId,L.id):{qty:0},Y=L&&O[L.id]||0,tt=!w&&L&&Y>F.qty+1e-6,et=Math.round((Number(M.qty)||0)*(Number(M.unitPrice)||0));return`
                    <tr data-line-idx="${K}" class="${tt?"row-danger":""}">
                      <td class="tc muted tnum">${K+1}</td>
                      <td>
                        <input class="input input-sm mono ln-sku-input" data-idx="${K}" value="${n(L?L.sku:"")}" placeholder="Gõ mã/tên hàng..." ${w?"disabled":""} />
                        ${L?`<div class="line-stock-hint text-brand">Tồn kho xuất: <strong class="tnum">${h.formatQty(F.qty)}</strong></div>`:""}
                      </td>
                      <td>
                        <div class="fw-600">${n(L?L.name:"— Chọn mã hàng —")}</div>
                        ${L&&L.altName?`<div class="muted text-2xs">${n(L.altName)}</div>`:""}
                      </td>
                      <td class="tc">${n(L?L.unit:"—")}</td>
                      <td>
                        <input class="input input-sm num ln-qty ${tt?"input-error":""}" type="number" min="0" step="any" data-idx="${K}" value="${M.qty}" ${w?"disabled":""} />
                        <div class="ln-stock-err" data-idx="${K}">
                          ${tt?`Vượt tồn (${h.formatQty(F.qty)})`:""}
                        </div>
                      </td>
                      <td class="tr">${h.formatMoney(M.unitPrice)}</td>
                      <td class="tr fw-700 ln-total" data-idx="${K}">${h.formatMoney(et)}</td>
                      <td><input class="input input-sm ln-note" data-idx="${K}" value="${n(M.note||"")}" placeholder="Ghi chú..." ${w?"disabled":""} /></td>
                      ${w?"":`<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${K}">${V.svg("x",13)}</button></td>`}
                    </tr>`}).join("")}
            </tbody>
          </table>
        </div>`:`
      <div class="table-wrap">
        <table class="erp-table">
          <thead>
            <tr>
              <th class="tc" style="width:42px">STT</th>
              <th style="min-width:160px">Mã hàng</th>
              <th>Tên hàng</th>
              <th class="tc" style="width:70px">ĐVT</th>
              <th class="tr" style="width:105px">Tồn phần mềm</th>
              <th class="tr" style="width:115px">SL thực đếm</th>
              <th class="tr" style="width:100px">Chênh lệch</th>
              <th class="tr" style="width:115px">Đơn giá</th>
              <th>Ghi chú kiểm kê</th>
              ${w?"":'<th class="tc" style="width:42px"></th>'}
            </tr>
          </thead>
          <tbody>
            ${s.lines.length===0?'<tr><td colspan="10" class="tc muted empty-cell">Bấm <strong>"Nạp danh sách hàng hóa tại kho"</strong> hoặc <strong>"+ Thêm dòng"</strong> để bắt đầu kiểm kê.</td></tr>':s.lines.map((M,K)=>{const L=y[M.productId],F=Number(M.diffQty)||0,Y=F>0?"text-success":F<0?"text-danger":"muted";return`
                  <tr data-line-idx="${K}">
                    <td class="tc muted tnum">${K+1}</td>
                    <td>
                      <input class="input input-sm mono ln-sku-input" data-idx="${K}" value="${n(L?L.sku:"")}" placeholder="Gõ mã/tên hàng..." ${w?"disabled":""} />
                    </td>
                    <td>
                      <div class="fw-600">${n(L?L.name:"— Chọn mã hàng —")}</div>
                      ${L&&L.altName?`<div class="muted text-2xs">${n(L.altName)}</div>`:""}
                    </td>
                    <td class="tc">${n(L?L.unit:"—")}</td>
                    <td class="tr fw-600">${h.formatQty(M.systemQty)}</td>
                    <td>
                      <input class="input input-sm num ln-actual" type="number" min="0" step="any" data-idx="${K}" value="${M.actualQty}" ${w?"disabled":""} />
                    </td>
                    <td class="tr fw-700 ln-diff ${Y}" data-idx="${K}">
                      ${F>0?"+":""}${h.formatQty(F)}
                    </td>
                    <td>
                      <input class="input input-sm num ln-price" type="number" min="0" step="any" data-idx="${K}" value="${M.unitPrice}" ${w?"disabled":""} />
                    </td>
                    <td><input class="input input-sm ln-note" data-idx="${K}" value="${n(M.note||"")}" placeholder="Nguyên nhân lệch..." ${w?"disabled":""} /></td>
                    ${w?"":`<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${K}">${V.svg("x",13)}</button></td>`}
                  </tr>`}).join("")}
          </tbody>
        </table>
      </div>`}function Q(T){const O=T.querySelector("#doc-totals-bar");O&&(O.innerHTML=g())}function z(T,O){const M=T.querySelector("#df-docno"),K=T.querySelector("#df-date"),L=T.querySelector("#df-note"),F=T.querySelector("#df-wh"),Y=T.querySelector("#df-wh-input"),tt=T.querySelector("#df-supplier-input"),et=T.querySelector("#df-receiver-input"),ht=T.querySelector("#df-reason"),ot=T.querySelector("#df-from-wh"),lt=T.querySelector("#df-to-wh"),vt=T.querySelector("#df-auditor");M&&(M.oninput=()=>{s.docNo=M.value.trim(),$=!0,k()}),L&&(L.oninput=()=>{s.note=L.value,k()}),ht&&(ht.onchange=()=>{s.reason=ht.value,k()}),vt&&(vt.oninput=()=>{s.auditor=vt.value,k()}),K&&(K.onchange=()=>{if(s.docDate=K.value,!$){const E=(r.documents||[]).filter(N=>N.type===t);s.docNo=h.generateDocNo(l.prefix,s.docDate,E),M&&(M.value=s.docNo)}Et(),k()});function Yt(){const E=d.map(A=>({id:A.id,label:A.name,sub:A.code})),N={};return s.warehouseName&&!s.warehouseId&&(N[s.warehouseName.trim()]=!0),s.lines.forEach(A=>{A.warehouseName&&!A.warehouseId&&(N[A.warehouseName.trim()]=!0)}),Object.keys(N).forEach(A=>{if(!A)return;E.some(q=>h.normalizeText(q.label)===h.normalizeText(A))||E.push({id:"",label:A,sub:"Kho mới"})}),E}function Zt(E){const N=s.warehouseId,A=s.warehouseName||(d.find(C=>C.id===N)||{}).name||"",U=String(E||"").trim(),q=h.normalizeText(U),B=U?d.find(C=>h.normalizeText(C.name)===q||h.normalizeText(C.code)===q):null;B?(s.warehouseId=B.id,s.warehouseName=B.name):(s.warehouseId="",s.warehouseName=U),t==="PN"&&s.lines.forEach((C,R)=>{const X=C.warehouseName||(d.find(Z=>Z.id===C.warehouseId)||{}).name||"";if(!C.warehouseId&&!C.warehouseName||N&&C.warehouseId===N||A&&h.normalizeText(X)===h.normalizeText(A)){C.warehouseId=s.warehouseId,C.warehouseName=s.warehouseName;const Z=T.querySelector(`.ln-wh-input[data-idx="${R}"]`);Z&&(Z.value=s.warehouseName||"")}}),k()}if(Y&&!w&&(Y.oninput=()=>Zt(Y.value),D.attachQuickCombobox(Y,Yt,E=>{Y.value=E.label,Zt(E.label)},{newHintPrefix:"Tự lưu kho mới"})),tt&&!w){const E=()=>i.map(A=>({id:A.id,label:A.name,sub:A.code})),N=A=>{const U=String(A||"").trim(),q=h.normalizeText(U),B=U?i.find(C=>h.normalizeText(C.name)===q||h.normalizeText(C.code)===q):null;B?(s.supplierId=B.id,s.supplierName=B.name):(s.supplierId="",s.supplierName=U),k()};tt.oninput=()=>N(tt.value),D.attachQuickCombobox(tt,E,A=>{tt.value=A.label,N(A.label)},{newHintPrefix:"Tự lưu NCC mới"})}if(et&&!w){const E=()=>p.map(A=>({id:A.id,label:A.name,sub:A.code})),N=A=>{const U=String(A||"").trim(),q=h.normalizeText(U),B=U?p.find(C=>h.normalizeText(C.name)===q||h.normalizeText(C.code)===q):null;B?(s.receiverId=B.id,s.receiverName=B.name):(s.receiverId="",s.receiverName=U),k()};et.oninput=()=>N(et.value),D.attachQuickCombobox(et,E,A=>{et.value=A.label,N(A.label)},{newHintPrefix:"Tự lưu người nhận mới"})}F&&(F.onchange=()=>{const E=s.warehouseId;s.warehouseId=F.value,t==="PN"&&s.lines.forEach(N=>{(!N.warehouseId||N.warehouseId===E)&&(N.warehouseId=s.warehouseId)}),Et(),k()}),ot&&(ot.onchange=()=>{s.fromWarehouseId=ot.value,Et(),k()}),lt&&(lt.onchange=()=>{s.toWarehouseId=lt.value,k()});function Et(){const E=m();s.lines.forEach(N=>{if(N.productId){if(t==="PX"&&!N.manualPrice){const A=G.getStockInfo(E,s.warehouseId,N.productId);N.unitPrice=A.avgCost,N.total=Math.round((Number(N.qty)||0)*N.unitPrice)}else if(t==="CK"){const A=G.getStockInfo(E,s.fromWarehouseId,N.productId);N.unitPrice=A.avgCost,N.total=Math.round((Number(N.qty)||0)*N.unitPrice)}else if(t==="KK"){const A=G.getStockInfo(E,s.warehouseId,N.productId),U=y[N.productId];N.systemQty=A.qty,N.diffQty=Math.round(((Number(N.actualQty)||0)-N.systemQty)*1e3)/1e3,N.unitPrice=A.avgCost>0?A.avgCost:U&&U.refImportPrice||0,N.diffValue=Math.round(N.diffQty*N.unitPrice)}}}),ct()}function ct(E,N){const A=T.querySelector("#doc-lines-holder");if(A&&(A.innerHTML=H(),te(A),Q(T),k(),E!==void 0&&N)){const U=A.querySelector(`tr[data-line-idx="${E}"] ${N}`);U&&(U.focus(),typeof U.select=="function"&&U.select())}}function Ot(E,N){const A=s.lines[E];if(A.productId=N.id,A.sku=N.sku,A.name=N.name,A.altName=N.altName||"",A.unit=N.unit,t==="PN")s.warehouseName&&!s.warehouseId?(A.warehouseId="",A.warehouseName=s.warehouseName):(!A.warehouseName||A.warehouseId)&&(A.warehouseId=s.warehouseId||N.defaultWarehouseId||f,A.warehouseName=""),A.locationText=h.formatLocation(N),A.unitPrice=Number(N.refImportPrice)||0,A.total=Math.round((Number(A.qty)||0)*A.unitPrice);else if(t==="PX"){const U=G.getStockInfo(m(),s.warehouseId,N.id);A.manualPrice||(A.unitPrice=U.avgCost),A.total=Math.round((Number(A.qty)||0)*(Number(A.unitPrice)||0))}else if(t==="CK"){const U=G.getStockInfo(m(),s.fromWarehouseId,N.id);A.unitPrice=U.avgCost,A.total=Math.round((Number(A.qty)||0)*A.unitPrice)}else if(t==="KK"){const U=G.getStockInfo(m(),s.warehouseId,N.id);A.systemQty=U.qty,A.actualQty=U.qty,A.diffQty=0,A.unitPrice=U.avgCost>0?U.avgCost:Number(N.refImportPrice)||0,A.diffValue=0}}function te(E){const N=m(),A=t==="PX"||t==="CK"?(q,B)=>{const C=t==="PX"?s.warehouseId:s.fromWarehouseId,R=G.getStockInfo(N,C,q.id).qty,X=G.getStockInfo(N,C,B.id).qty;return X>0!=R>0?X>0?1:-1:X-R}:null;E.querySelectorAll(".ln-sku-input").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);D.attachSkuCombobox(q,r.products||[],C=>{if(t==="PX"||t==="KK"){const R=G.getStockInfo(N,s.warehouseId,C.id);return`Tồn: ${h.formatQty(R.qty)} ${C.unit} | BQGQ: ${h.formatMoney(R.avgCost)}đ`}if(t==="CK"){const R=G.getStockInfo(N,s.fromWarehouseId,C.id);return`Tồn kho xuất: ${h.formatQty(R.qty)} ${C.unit}`}return`Đơn giá TK: ${h.formatMoney(C.refImportPrice||0)}đ`},C=>{Ot(B,C),ct(B,t==="KK"?".ln-actual":".ln-qty")},{allowCustom:t==="PN",sortFn:A,onCustomEnter(){const C=E.querySelector(`tr[data-line-idx="${B}"] .ln-name`);C&&C.focus()}}),t==="PN"?q.addEventListener("input",()=>{const C=s.lines[B],R=q.value.trim(),X=R?(r.products||[]).find(_=>String(_.sku||"").trim().toUpperCase()===R.toUpperCase()):null;if(X&&C.productId!==X.id){Ot(B,X);const _=E.querySelector(`tr[data-line-idx="${B}"]`);if(_){const Z=_.querySelector(".ln-name"),nt=_.querySelector(".ln-altname"),at=_.querySelector(".ln-unit"),ut=_.querySelector(".ln-price"),gt=_.querySelector(".ln-loc");Z&&(Z.value=X.name,Z.readOnly=!0),nt&&(nt.value=X.altName||"",nt.readOnly=!0),at&&(at.value=X.unit,at.readOnly=!0),ut&&(ut.value=C.unitPrice),gt&&!gt.value&&(gt.value=C.locationText==="—"?"":C.locationText);const $t=E.querySelector(`.ln-total[data-idx="${B}"]`);$t&&($t.textContent=h.formatMoney(C.total))}Q(T)}else if(!X){if(C.productId){C.productId="";const _=E.querySelector(`tr[data-line-idx="${B}"]`);if(_){const Z=_.querySelector(".ln-name"),nt=_.querySelector(".ln-altname"),at=_.querySelector(".ln-unit");Z&&(Z.readOnly=!1,Z.value="",C.name=""),nt&&(nt.readOnly=!1,nt.value="",C.altName=""),at&&(at.readOnly=!1,at.value="",C.unit="")}}C.sku=q.value}k()}):q.addEventListener("input",()=>{const C=s.lines[B],R=q.value.trim(),X=h.normalizeText(R),_=R?(r.products||[]).find(Z=>String(Z.sku||"").trim().toUpperCase()===R.toUpperCase()||h.normalizeText(Z.name)===X||Z.altName&&h.normalizeText(Z.altName)===X):null;_&&C.productId!==_.id?(Ot(B,_),ct(B,t==="KK"?".ln-actual":".ln-qty")):!_&&C.productId&&(C.productId="",k())})}),E.querySelectorAll(".ln-name").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.oninput=()=>{s.lines[B].name=q.value,k()}}),E.querySelectorAll(".ln-altname").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.oninput=()=>{s.lines[B].altName=q.value,k()}});function U(){const q=s.lines.map(B=>B.unit);return h.getUnitSuggestions(r,q).map(B=>({id:B,label:B,sub:""}))}E.querySelectorAll(".ln-unit").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.oninput=()=>{s.lines[B].unit=q.value,k()},w||D.attachQuickCombobox(q,U,C=>{q.value=C.label,s.lines[B].unit=C.label,k()},{newHintPrefix:"Dùng ĐVT mới",selectOnFocus:!0,hideWhenEmpty:!0,minWidth:160,onEnter(){const C=E.querySelector(`tr[data-line-idx="${B}"] .ln-qty`);C&&(C.focus(),C.select())}})}),E.querySelectorAll(".ln-qty").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.onfocus=()=>{typeof q.select=="function"&&q.select()},q.oninput=()=>{const C=s.lines[B];C.qty=Math.max(0,Number(q.value)||0),C.total=Math.round(C.qty*(Number(C.unitPrice)||0));const R=E.querySelector(`.ln-total[data-idx="${B}"]`);if(R&&(R.textContent=h.formatMoney(C.total)),(t==="PX"||t==="CK")&&C.productId){const X=t==="PX"?s.warehouseId:s.fromWarehouseId,_=G.getStockInfo(N,X,C.productId),nt=s.lines.filter(at=>at.productId===C.productId).reduce((at,ut)=>at+(Number(ut.qty)||0),0)>_.qty+1e-6;s.lines.forEach((at,ut)=>{if(at.productId!==C.productId)return;const gt=E.querySelector(`.ln-qty[data-idx="${ut}"]`);gt&&gt.classList.toggle("input-error",nt);const $t=E.querySelector(`tr[data-line-idx="${ut}"]`);$t&&$t.classList.toggle("row-danger",nt);const me=E.querySelector(`.ln-stock-err[data-idx="${ut}"]`);me&&(me.textContent=nt?`Vượt tồn (${h.formatQty(_.qty)})`:"")})}Q(T),k()},q.onkeydown=C=>{if(C.key!=="Enter")return;C.preventDefault();const R=E.querySelector(`tr[data-line-idx="${B}"] .ln-price:not(:disabled)`);if(R)R.focus(),R.select();else if(B===s.lines.length-1)s.lines.push(v(t,s.warehouseId,s.warehouseName)),ct(s.lines.length-1,".ln-sku-input");else{const X=E.querySelector(`tr[data-line-idx="${B+1}"] .ln-sku-input`);X&&X.focus()}}}),E.querySelectorAll(".ln-price").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.onfocus=()=>{typeof q.select=="function"&&q.select()},q.oninput=()=>{const C=s.lines[B];if(C.unitPrice=Math.max(0,Math.round(Number(q.value)||0)),t==="KK")C.diffValue=Math.round((Number(C.diffQty)||0)*C.unitPrice);else{C.total=Math.round((Number(C.qty)||0)*C.unitPrice);const R=E.querySelector(`.ln-total[data-idx="${B}"]`);R&&(R.textContent=h.formatMoney(C.total))}Q(T),k()},q.onkeydown=C=>{if(C.key==="Enter")if(C.preventDefault(),B===s.lines.length-1)s.lines.push(v(t,s.warehouseId,s.warehouseName)),ct(s.lines.length-1,".ln-sku-input");else{const R=E.querySelector(`tr[data-line-idx="${B+1}"] .ln-sku-input`);R&&R.focus()}}}),E.querySelectorAll(".ln-manual-price").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.onchange=()=>{const C=s.lines[B];if(C.manualPrice=q.checked,!C.manualPrice&&C.productId){const R=G.getStockInfo(N,s.warehouseId,C.productId);C.unitPrice=R.avgCost,C.total=Math.round((Number(C.qty)||0)*C.unitPrice)}ct(B,".ln-price")}}),E.querySelectorAll(".ln-actual").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.oninput=()=>{const C=s.lines[B];C.actualQty=Math.max(0,Number(q.value)||0),C.diffQty=Math.round((C.actualQty-(Number(C.systemQty)||0))*1e3)/1e3,C.diffValue=Math.round(C.diffQty*(Number(C.unitPrice)||0));const R=E.querySelector(`.ln-diff[data-idx="${B}"]`);R&&(R.textContent=`${C.diffQty>0?"+":""}${h.formatQty(C.diffQty)}`,R.className=`tr fw-700 ln-diff ${C.diffQty>0?"text-success":C.diffQty<0?"text-danger":"muted"}`),Q(T),k()}}),E.querySelectorAll(".ln-note").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.oninput=()=>{s.lines[B].note=q.value,k()}}),E.querySelectorAll(".ln-wh-input").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10),C=R=>{const X=String(R||"").trim(),_=h.normalizeText(X),Z=X?d.find(nt=>h.normalizeText(nt.name)===_||h.normalizeText(nt.code)===_):null;Z?(s.lines[B].warehouseId=Z.id,s.lines[B].warehouseName=Z.name):(s.lines[B].warehouseId="",s.lines[B].warehouseName=X),k()};q.oninput=()=>C(q.value),w||D.attachQuickCombobox(q,Yt,R=>{q.value=R.label,C(R.label)},{newHintPrefix:"Tự lưu kho mới"})}),E.querySelectorAll(".ln-loc").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.oninput=()=>{s.lines[B].locationText=q.value,k()}}),E.querySelectorAll(".ln-del").forEach(q=>{const B=parseInt(q.getAttribute("data-idx"),10);q.onclick=()=>{s.lines.splice(B,1),ct()}})}const ee=T.querySelector("#doc-lines-holder");ee&&te(ee);const ne=T.querySelector("#btn-add-line");ne&&(ne.onclick=()=>{s.lines.push(v(t,s.warehouseId,s.warehouseName)),ct(s.lines.length-1,".ln-sku-input")});const ae=T.querySelector("#btn-kk-load-wh");ae&&(ae.onclick=()=>{const E=m(),N={};s.lines.forEach(U=>{U.productId&&(N[U.productId]=!0)});let A=0;(r.products||[]).forEach(U=>{if(N[U.id])return;const q=G.getStockInfo(E,s.warehouseId,U.id);(q.qty>0||U.defaultWarehouseId===s.warehouseId)&&(s.lines.push({id:h.uid("ln"),productId:U.id,systemQty:q.qty,actualQty:q.qty,diffQty:0,unitPrice:q.avgCost>0?q.avgCost:Number(U.refImportPrice)||0,diffValue:0,note:""}),A++)}),A===0?D.toast("Đã nạp đầy đủ các mặt hàng thuộc kho này.","info"):ct()});const oe=O.querySelector("#dm-close");oe&&(oe.onclick=D.closeModal);const se=O.querySelector("#dm-print");se&&(se.onclick=()=>{D.openPrintModal(s,r,E=>{e.mutateState(N=>{N.settings.paperSize=E},null,!0)})});const re=O.querySelector("#dm-cancel-approved");re&&(re.onclick=()=>Xe(e,o||s));const ie=O.querySelector("#dm-clone-draft");ie&&(ie.onclick=()=>{const E=(s.lines||[]).map(N=>({...N,id:h.uid("ln")}));D.closeModal(),Nt(e,t,null,E)});const le=T.querySelector("#btn-reset-temp-draft");le&&(le.onclick=()=>{Pt(t),D.closeModal(),Nt(e,t,null,[])});function ce(E){let N;if(t==="PN"){N=[];for(let X=0;X<s.lines.length;X++){const _=s.lines[X],Z=!!(_.sku&&_.sku.trim()),nt=!!(_.name&&_.name.trim()||_.altName&&_.altName.trim());if(!(!_.productId&&!Z&&!nt)){if(!_.productId&&Z&&!nt)return D.toast(`Dòng ${X+1}: Vui lòng nhập Tên hàng cho mã mới "${_.sku}".`,"warning"),null;N.push(_)}}}else N=s.lines.filter(X=>!!X.productId);if(N.length===0)return D.toast("Vui lòng nhập ít nhất 1 mặt hàng.","warning"),null;const A=JSON.parse(JSON.stringify(r));let U=[],q=[],B=[],C=[],R={...s,lines:N};if(t==="PN"){if(!s.warehouseId&&!(s.warehouseName&&s.warehouseName.trim()))return D.toast("Vui lòng chọn hoặc gõ tên Kho nhập chính.","warning"),null;const X=Fe(A,s,N);R=X.doc,U=X.createdNames,q=X.createdWarehouses,B=X.createdSuppliers}else if(t==="PX"){const X=We(A,R);R=X.doc,C=X.createdReceivers}if(E){const X=G.validateDocumentMutation(A,R,"APPROVED");if(!X.ok)return D.toast(X.error,"error"),null}return{simState:A,candidate:R,createdNames:U,createdWarehouses:q,createdSuppliers:B,createdReceivers:C}}function de(E){const N=[];return E.createdWarehouses.length>0&&N.push(`${E.createdWarehouses.length} kho mới (${E.createdWarehouses.join(", ")})`),E.createdSuppliers.length>0&&N.push(`${E.createdSuppliers.length} NCC mới`),E.createdReceivers.length>0&&N.push(`${E.createdReceivers.length} người nhận mới`),E.createdNames.length>0&&N.push(`${E.createdNames.length} mặt hàng mới`),N.length>0?` & tự lưu ${N.join(", ")}`:""}function ue(E,N,A){t==="PN"?(N.createdWarehouses.length>0&&(E.warehouses=N.simState.warehouses,e.pushAudit(E,"TỰ THÊM KHO","WAREHOUSE",A,`Tự lưu kho mới từ ${A}: ${N.createdWarehouses.join(", ")}`)),N.createdSuppliers.length>0&&(E.partners=N.simState.partners,e.pushAudit(E,"TỰ THÊM NCC","PARTNER",A,`Tự lưu NCC mới từ ${A}: ${N.createdSuppliers.join(", ")}`)),N.createdNames.length>0&&(E.products=N.simState.products,e.pushAudit(E,"TỰ THÊM HÀNG","PRODUCT",A,`Tự lưu hàng mới từ ${A}: ${N.createdNames.join(", ")}`))):t==="PX"&&N.createdReceivers.length>0&&(E.partners=N.simState.partners,e.pushAudit(E,"TỰ THÊM NGƯỜI NHẬN","PARTNER",A,`Tự lưu người nhận từ ${A}: ${N.createdReceivers.join(", ")}`))}const he=O.querySelector("#dm-save-draft");he&&(he.onclick=()=>{const E=ce(!1);if(!E)return;const N={...E.candidate,status:"DRAFT"};Pt(t),D.closeModal(),e.mutateState(A=>{ue(A,E,N.docNo),A.documents.some(q=>q.id===N.id)?(A.documents=A.documents.map(q=>q.id===N.id?N:q),e.pushAudit(A,"CẬP NHẬT NHÁP",t,N.docNo,`Lưu nháp ${N.docNo} (${N.lines.length} dòng)`)):(A.documents.push(N),e.pushAudit(A,"TẠO NHÁP",t,N.docNo,`Tạo nháp ${N.docNo} (${N.lines.length} dòng)`))},`Đã lưu nháp ${N.docNo}${de(E)}.`)});const pe=O.querySelector("#dm-approve");pe&&(pe.onclick=()=>{const E=ce(!0);if(!E)return;const N=G.prepareDocBeforeApprove(E.simState,E.candidate);Pt(t),D.closeModal(),e.mutateState(A=>{ue(A,E,N.docNo),A.documents.some(B=>B.id===N.id)?A.documents=A.documents.map(B=>B.id===N.id?N:B):A.documents.push(N);const q=N.adjustmentDocNo?` (sinh phiếu ĐC ${N.adjustmentDocNo})`:"";e.pushAudit(A,`DUYỆT ${t}`,t,N.docNo,`Duyệt ${l.singular} ${N.docNo}${q} (${N.lines.length} dòng)`)},`Đã duyệt ${N.docNo}${de(E)}.`)})}const P=`
    ${S()}
    <div class="toolbar toolbar-compact">
      <div class="toolbar-group">
        <span class="fw-700 text-md">Chi tiết hàng hóa</span>
        ${I?'<span class="badge badge-info">Đã khôi phục nháp đang gõ</span>':""}
      </div>
      <div class="toolbar-group">
        ${I?'<button class="btn btn-xs" id="btn-reset-temp-draft">Làm mới phiếu</button>':""}
        ${!w&&t==="KK"?`<button class="btn btn-sm" id="btn-kk-load-wh">${V.svg("package",14)} Nạp danh sách hàng hóa tại kho</button>`:""}
        ${w?"":`<button class="btn btn-sm btn-primary" id="btn-add-line">${V.svg("plus",14)} Thêm dòng</button>`}
      </div>
    </div>
    <div id="doc-lines-holder">${H()}</div>
    <div id="doc-totals-bar" class="voucher-totals-bar">${g()}</div>`,x=`
    <div class="toolbar-group">
      <button class="btn btn-sm" id="dm-print">${V.svg("printer",14)} In phiếu A4/A5</button>
      ${s.status==="APPROVED"?'<button class="btn btn-sm btn-outline-danger" id="dm-cancel-approved">Hủy phiếu (Hoàn tồn)</button>':""}
      ${s.status!=="DRAFT"?'<button class="btn btn-sm" id="dm-clone-draft">Nhân bản phiếu mới</button>':""}
    </div>
    <div class="toolbar-group">
      <button class="btn" id="dm-close">Đóng</button>
      ${w?"":'<button class="btn" id="dm-save-draft">Lưu Nháp</button>'}
      ${w?"":`<button class="btn btn-primary" id="dm-approve">${V.svg("check",14)} ${t==="KK"?"Duyệt & Cân bằng tồn":"Lưu & Duyệt phiếu"}</button>`}
    </div>`;D.openModal({titleHTML:`${V.svg(l.icon,17)}<span>${u?`Tạo ${l.singular} mới`:`${l.singular}: ${n(s.docNo)}`}</span> ${Re(s.status)}`,size:"xl",bodyHTML:P,footerHTML:x,onMount:z})}function Jt(e,t){const{state:o}=t,a=h.escapeHTML,n=t.viewState.audit||(t.viewState.audit={search:"",page:1}),r=h.normalizeText(n.search||""),l=(o.auditLogs||[]).filter(y=>r?h.normalizeText(`${y.actor} ${y.action} ${y.entityType} ${y.entityCode} ${y.summary}`).includes(r):!0).slice().sort((y,d)=>String(d.timestamp||"").localeCompare(String(y.timestamp||""))),c=D.paginate(l,n.page,30);n.page=c.page,e.innerHTML=`
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${V.svg("history",17)}<span>Lịch sử thao tác hệ thống (${l.length} bản ghi)</span></h2>
        <div class="search-wrap">
          ${V.svg("search",14)}
          <input class="input input-sm w-search-lg" id="audit-search" placeholder="Lọc người thao tác, số phiếu, hành động..." value="${a(n.search)}" />
        </div>
      </div>
      <div class="panel-body">
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th style="width:150px">Thời gian</th>
                <th style="width:175px">Người thao tác</th>
                <th style="width:145px">Hành động</th>
                <th style="width:130px">Đối tượng / Phiếu</th>
                <th>Nội dung chi tiết</th>
              </tr>
            </thead>
            <tbody>
              ${l.length===0?'<tr><td colspan="5" class="tc muted empty-cell">Chưa có lịch sử thao tác phù hợp.</td></tr>':c.items.map(y=>`
                    <tr>
                      <td class="muted tnum">${h.formatDateTimeVN(y.timestamp)}</td>
                      <td class="fw-600">${a(y.actor||"Hệ thống")}</td>
                      <td><span class="badge badge-neutral">${a(y.action)}</span></td>
                      <td class="mono fw-700">${a(y.entityCode||y.entityType||"—")}</td>
                      <td>${a(y.summary)}</td>
                    </tr>`).join("")}
            </tbody>
          </table>
        </div>
        ${D.renderPagerHTML("audit-pager",c)}
      </div>
    </div>`,D.bindPager(e,"audit-pager",y=>{n.page=y,t.rerender()});const u=e.querySelector("#audit-search");u&&(u.oninput=()=>{n.search=u.value,n.page=1,t.rerenderKeepFocus("audit-search",u.selectionStart)})}const ft={render:Ue,renderOps:ya,openDocumentModal:Nt,renderAuditLogs:Jt,clearAllTempDrafts:ua,materializePNProducts:Ve,materializePNEntities:Fe,materializePXEntities:We};function ba(e,t){const{state:o}=t,a=h.escapeHTML,n=t.viewState.reports||(t.viewState.reports={tab:"nxt",fromDate:h.firstDayOfMonthISO(),toDate:h.todayISO(),warehouseId:"ALL",search:"",includeTransfers:!0,page:1}),r=n.tab==="audit"?"audit":"nxt";e.innerHTML=`
    <div class="subtabs" id="rep-subtabs">
      <button class="subtab-btn ${r==="nxt"?"active":""}" data-rtab="nxt">Tổng hợp Nhập - Xuất - Tồn</button>
      <button class="subtab-btn ${r==="audit"?"active":""}" data-rtab="audit">Lịch sử thao tác (${(o.auditLogs||[]).length})</button>
    </div>
    <div id="rep-tab-body"></div>`,e.querySelectorAll("#rep-subtabs [data-rtab]").forEach(i=>{i.onclick=()=>{n.tab=i.getAttribute("data-rtab"),t.rerender()}});const l=e.querySelector("#rep-tab-body");if(r==="audit"){Jt(l,t);return}const c=G.computeNXTReport(o,n),u=D.paginate(c.rows,n.page,50);n.page=u.page;const y={};(o.warehouses||[]).forEach(i=>{y[i.id]=i});const d=['<option value="ALL">Tất cả các kho</option>'].concat((o.warehouses||[]).map(i=>`<option value="${a(i.id)}" ${n.warehouseId===i.id?"selected":""}>${a(i.name)}</option>`)).join(""),f=n.warehouseId==="ALL"?"Tất cả các kho":(y[n.warehouseId]||{}).name||"—";l.innerHTML=`
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">
          ${V.svg("barChart",17)}
          <span>Báo cáo Tổng hợp N - X - T</span>
        </h2>
        <div class="toolbar-group">
          <button class="btn btn-primary btn-sm" id="btn-export-nxt-xlsx">
            ${V.svg("fileSpreadsheet",14)} Xuất Excel (.xlsx)
          </button>
        </div>
      </div>
      <div class="panel-body">
        <div class="toolbar filter-surface">
          <div class="toolbar-group">
            <div class="field w-date-field">
              <label class="field-label">Từ ngày</label>
              <input class="input input-sm" type="date" id="nxt-from" value="${a(n.fromDate)}" />
            </div>
            <div class="field w-date-field">
              <label class="field-label">Đến ngày</label>
              <input class="input input-sm" type="date" id="nxt-to" value="${a(n.toDate)}" />
            </div>
            <div class="field w-wh-field">
              <label class="field-label">Kho</label>
              <select class="select select-sm" id="nxt-wh">${d}</select>
            </div>
            <div class="field w-search-field">
              <label class="field-label">Tìm hàng hóa / Kệ-Hộp</label>
              <div class="search-wrap">
                ${V.svg("search",14)}
                <input class="input input-sm" id="nxt-search" placeholder="Mã, tên kỹ thuật, truyền thống..." value="${a(n.search)}" />
              </div>
            </div>
          </div>

          <div class="toolbar-group align-end">
            <button class="btn btn-xs" id="nxt-preset-this">Tháng này</button>
            <button class="btn btn-xs" id="nxt-preset-prev">Tháng trước</button>
            <button class="btn btn-xs" id="nxt-preset-year">Từ đầu năm</button>
          </div>
        </div>

        <div class="table-wrap table-wrap-sticky">
          <table class="erp-table nxt-table">
            <thead>
              <tr class="tier-1">
                <th rowspan="2" class="col-sticky-1 tc">STT</th>
                <th rowspan="2" class="col-sticky-2 tl">Mã hàng</th>
                <th rowspan="2" class="tl">Tên kỹ thuật</th>
                <th rowspan="2" class="tl">Tên truyền thống</th>
                <th rowspan="2" class="tc nxt-col-unit">ĐVT</th>
                <th colspan="2" class="col-open">Tồn đầu</th>
                <th colspan="2" class="col-in">Nhập</th>
                <th colspan="2" class="col-out">Xuất</th>
                <th colspan="3" class="col-close">Tồn cuối</th>
              </tr>
              <tr class="tier-2">
                <th class="col-open">SL</th>
                <th class="col-open">Đơn giá</th>
                <th class="col-in">SL</th>
                <th class="col-in">Đơn giá</th>
                <th class="col-out">SL</th>
                <th class="col-out">Đơn giá</th>
                <th class="col-close">SL</th>
                <th class="col-close">Đơn giá</th>
                <th class="col-close">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              ${c.rows.length===0?'<tr><td colspan="14" class="tc muted empty-cell">Không có mặt hàng nào khớp bộ lọc báo cáo.</td></tr>':u.items.map((i,p)=>{const v=i.product;return`
                    <tr class="clickable-row" data-nxt-pid="${a(v.id)}" title="Vị trí: ${a(h.formatLocation(v))} — Bấm để xem Thẻ kho">
                      <td class="col-sticky-1 tc muted tnum">${u.startIdx+p+1}</td>
                      <td class="col-sticky-2 mono fw-700 text-brand cell-truncate" title="${a(v.sku)}">${a(v.sku)}</td>
                      <td class="fw-600 cell-truncate nxt-col-tech" title="${a(v.name)}">${a(v.name)}</td>
                      <td class="cell-truncate nxt-col-alt" title="${a(v.altName||"")}">${v.altName?a(v.altName):'<span class="muted">—</span>'}</td>
                      <td class="tc">${a(v.unit)}</td>
                      <td class="tr">${h.formatQty(i.openQty)}</td>
                      <td class="tr muted">${i.openQty>0?h.formatMoney(i.openPrice):"0"}</td>
                      <td class="tr text-success ${i.inQty>0?"fw-700":""}">${h.formatQty(i.inQty)}</td>
                      <td class="tr muted">${i.inQty>0?h.formatMoney(i.inPrice):"0"}</td>
                      <td class="tr text-danger ${i.outQty>0?"fw-700":""}">${h.formatQty(i.outQty)}</td>
                      <td class="tr muted">${i.outQty>0?h.formatMoney(i.outPrice):"0"}</td>
                      <td class="tr fw-700">${h.formatQty(i.closeQty)}</td>
                      <td class="tr">${i.closeQty>0?h.formatMoney(i.closePrice):"0"}</td>
                      <td class="tr fw-700 nxt-close-val">${h.formatMoney(i.closeValue)}</td>
                    </tr>`}).join("")}
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="5" class="tc">TỔNG CỘNG (${c.rows.length} mã hàng)</td>
                <td class="tr">${h.formatQty(c.totals.openQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr text-success">${h.formatQty(c.totals.inQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr text-danger">${h.formatQty(c.totals.outQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr">${h.formatQty(c.totals.closeQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr text-navy nxt-grand-total">${h.formatMoney(c.totals.closeValue)} đ</td>
              </tr>
            </tfoot>
          </table>
        </div>
        ${D.renderPagerHTML("nxt-pager",u)}
      </div>
    </div>`,D.bindPager(l,"nxt-pager",i=>{n.page=i,t.rerender()}),e.querySelector("#nxt-from").onchange=i=>{n.fromDate=i.target.value,n.page=1,t.rerender()},e.querySelector("#nxt-to").onchange=i=>{n.toDate=i.target.value,n.page=1,t.rerender()},e.querySelector("#nxt-wh").onchange=i=>{n.warehouseId=i.target.value,n.page=1,t.rerender()};const b=e.querySelector("#nxt-search");b&&(b.oninput=()=>{n.search=b.value,n.page=1,t.rerenderKeepFocus("nxt-search",b.selectionStart)}),e.querySelector("#nxt-preset-this").onclick=()=>{n.fromDate=h.firstDayOfMonthISO(),n.toDate=h.todayISO(),n.page=1,t.rerender()},e.querySelector("#nxt-preset-prev").onclick=()=>{const i=new Date(`${h.todayISO()}T00:00:00`),p=new Date(i.getFullYear(),i.getMonth()-1,1),v=new Date(i.getFullYear(),i.getMonth(),0),s=I=>`${I.getFullYear()}-${String(I.getMonth()+1).padStart(2,"0")}-${String(I.getDate()).padStart(2,"0")}`;n.fromDate=s(p),n.toDate=s(v),n.page=1,t.rerender()},e.querySelector("#nxt-preset-year").onclick=()=>{n.fromDate=`${h.todayISO().slice(0,4)}-01-01`,n.toDate=h.todayISO(),n.page=1,t.rerender()},e.querySelector("#btn-export-nxt-xlsx").onclick=()=>{Mt.exportNXTToXlsx(c,{companyName:o.settings&&o.settings.companyName,warehouseName:f}),D.toast("Đã xuất báo cáo Excel N - X - T thành công.","success")},e.querySelectorAll("[data-nxt-pid]").forEach(i=>{i.onclick=()=>{je(t,i.getAttribute("data-nxt-pid"),{warehouseId:n.warehouseId,fromDate:n.fromDate,toDate:n.toDate})}})}function je(e,t,o={}){const{state:a}=e,n=h.escapeHTML,r={warehouseId:"ALL",fromDate:h.firstDayOfMonthISO(),toDate:h.todayISO(),...o};function l(){const c=G.computeStockCard(a,t,r),u=c.product||{},y=['<option value="ALL">Tất cả các kho</option>'].concat((a.warehouses||[]).map(d=>`<option value="${n(d.id)}" ${r.warehouseId===d.id?"selected":""}>${n(d.name)}</option>`)).join("");return`
      <div class="alert-banner alert-info stockcard-banner">
        <div>
          <div class="stockcard-title">${n(u.sku||"")} — ${n(u.name||"")}</div>
          ${u.altName?`<div class="stockcard-alt">Tên truyền thống: <strong>${n(u.altName)}</strong></div>`:""}
          <div class="text-xs">ĐVT: <strong>${n(u.unit||"")}</strong> · Vị trí: <strong>${n(h.formatLocation(u))}</strong> ${u.locationNote?`(${n(u.locationNote)})`:""}</div>
        </div>
        <div class="toolbar-group">
          <select class="select select-sm w-wh-select" id="sc-wh">${y}</select>
          <input class="input input-sm w-date-compact" type="date" id="sc-from" value="${n(r.fromDate)}" />
          <input class="input input-sm w-date-compact" type="date" id="sc-to" value="${n(r.toDate)}" />
        </div>
      </div>

      <div class="stats-grid stats-grid-compact">
        <div class="stat-card stat-card-compact">
          <div class="stat-top"><span>Tồn đầu kỳ</span></div>
          <div class="stat-value stat-value-sm">${h.formatQty(c.openingQty)} ${n(u.unit||"")}</div>
          <div class="stat-foot">${h.formatMoney(c.openingValue)} đ (Đơn giá: ${h.formatMoney(c.openingAvgCost)})</div>
        </div>
        <div class="stat-card stat-card-compact">
          <div class="stat-top"><span>Tổng Nhập trong kỳ</span></div>
          <div class="stat-value stat-value-sm text-success">+${h.formatQty(c.totalInQty)}</div>
          <div class="stat-foot">${h.formatMoney(c.totalInValue)} đ</div>
        </div>
        <div class="stat-card stat-card-compact">
          <div class="stat-top"><span>Tổng Xuất trong kỳ</span></div>
          <div class="stat-value stat-value-sm text-danger">-${h.formatQty(c.totalOutQty)}</div>
          <div class="stat-foot">${h.formatMoney(c.totalOutValue)} đ</div>
        </div>
        <div class="stat-card stat-card-compact stat-card-highlight">
          <div class="stat-top"><span>Tồn cuối kỳ</span></div>
          <div class="stat-value stat-value-sm text-brand">${h.formatQty(c.closingQty)} ${n(u.unit||"")}</div>
          <div class="stat-foot">${h.formatMoney(c.closingValue)} đ (BQGQ: ${h.formatMoney(c.closingAvgCost)})</div>
        </div>
      </div>

      <div class="table-wrap table-scroll-y">
        <table class="erp-table">
          <thead>
            <tr>
              <th>Ngày CT</th>
              <th>Số phiếu</th>
              <th>Loại GD</th>
              <th>Kho</th>
              <th>Đối tượng / Diễn giải</th>
              <th class="tr">SL Nhập</th>
              <th class="tr">Đơn giá Nhập</th>
              <th class="tr">SL Xuất</th>
              <th class="tr">Đơn giá Xuất</th>
              <th class="tr">Tồn lũy kế</th>
              <th class="tr">Giá trị tồn</th>
            </tr>
          </thead>
          <tbody>
            <tr class="opening-row">
              <td class="tnum">${h.formatDateVN(r.fromDate)}</td>
              <td colspan="4">Số dư Tồn đầu kỳ</td>
              <td class="tr">—</td><td class="tr">—</td><td class="tr">—</td><td class="tr">—</td>
              <td class="tr fw-700">${h.formatQty(c.openingQty)}</td>
              <td class="tr">${h.formatMoney(c.openingValue)}</td>
            </tr>
            ${c.movements.length===0?'<tr><td colspan="11" class="tc muted empty-cell">Không phát sinh giao dịch nhập/xuất trong khoảng thời gian này.</td></tr>':c.movements.map(d=>`
                  <tr>
                    <td class="tnum">${h.formatDateVN(d.docDate)}</td>
                    <td><button class="sku-link mono" data-sc-doc="${n(d.docId)}" data-sc-type="${n(d.docType)}">${n(d.docNo)}</button></td>
                    <td>${n(d.typeLabel)}</td>
                    <td>${n(d.warehouseName)}</td>
                    <td>
                      <div>${n(d.partnerOrDesc)}</div>
                      ${d.note?`<div class="muted text-2xs">${n(d.note)}</div>`:""}
                    </td>
                    <td class="tr text-success fw-600">${d.inQty>0?h.formatQty(d.inQty):"—"}</td>
                    <td class="tr muted">${d.inQty>0?h.formatMoney(d.inPrice):"—"}</td>
                    <td class="tr text-danger fw-600">${d.outQty>0?h.formatQty(d.outQty):"—"}</td>
                    <td class="tr muted">${d.outQty>0?h.formatMoney(d.outPrice):"—"}</td>
                    <td class="tr fw-700">${h.formatQty(d.runningQty)}</td>
                    <td class="tr">${h.formatMoney(d.runningValue)}</td>
                  </tr>`).join("")}
          </tbody>
        </table>
      </div>`}D.openModal({titleHTML:`${V.svg("package",17)}<span>Thẻ Kho Chi Tiết</span>`,size:"xl",bodyHTML:l(),footerHTML:`
      <div class="muted text-xs">Bấm vào Số phiếu để mở xem chi tiết chứng từ gốc</div>
      <button class="btn" id="sc-close">Đóng</button>`,onMount(c,u){function y(){const d=c.querySelector("#sc-wh"),f=c.querySelector("#sc-from"),b=c.querySelector("#sc-to");d&&(d.onchange=()=>{r.warehouseId=d.value,c.innerHTML=l(),y()}),f&&(f.onchange=()=>{r.fromDate=f.value,c.innerHTML=l(),y()}),b&&(b.onchange=()=>{r.toDate=b.value,c.innerHTML=l(),y()}),c.querySelectorAll("[data-sc-doc]").forEach(i=>{i.onclick=()=>{const p=i.getAttribute("data-sc-doc"),v=i.getAttribute("data-sc-type");D.closeModal(),e.navigateAndOpenDoc(v,p)}})}y(),u.querySelector("#sc-close").onclick=D.closeModal}})}const ze={render:ba,openStockCardModal:je};function va(e){const t=mt.buildBackupPayload(e),o=JSON.stringify(t,null,2),a=new Blob([o],{type:"application/json;charset=utf-8"}),n=h.compactDate(h.todayISO());h.downloadBlob(a,`Backup_Quan_Ly_Kho_${n}.json`),D.toast("Đã tải xuống file sao lưu JSON.","success")}async function $a(e,t){try{const o=await e.text(),{state:a,exportedAt:n}=mt.parseBackupPayload(o),r=h.escapeHTML,l=n?`<div class="restore-meta-row"><span>Thời điểm xuất:</span><strong>${r(h.formatDateTimeVN(n))}</strong></div>`:"";if(!await D.confirmDialog({title:"Xác nhận khôi phục dữ liệu từ file JSON",danger:!0,confirmText:"Xác nhận khôi phục",bodyHTML:`
        <p class="dialog-message">Bạn đang chuẩn bị khôi phục toàn bộ dữ liệu từ file <strong>${r(e.name)}</strong>:</p>
        <div class="restore-summary-box">
          ${l}
          <div class="restore-meta-row"><span>Số kho hàng:</span><strong class="tnum">${a.warehouses.length} kho</strong></div>
          <div class="restore-meta-row"><span>Danh mục hàng hóa:</span><strong class="tnum">${a.products.length} mã hàng</strong></div>
          <div class="restore-meta-row"><span>Chứng từ phát sinh:</span><strong class="tnum">${a.documents.length} phiếu</strong></div>
          <div class="restore-meta-row"><span>Đối tượng NCC / Người nhận:</span><strong class="tnum">${a.partners.length} đối tượng</strong></div>
        </div>
        <p class="dialog-note">Hệ thống sẽ tự động tạo bản sao lưu dự phòng trên máy chủ trước khi áp dụng dữ liệu mới. Bạn có chắc chắn muốn tiếp tục?</p>`}))return;await t.onRestoreState(a,e.name)}catch(o){D.toast(o.message||"File JSON không hợp lệ.","error")}}function wa({getState:e,onSaveSettings:t,onRestoreState:o}){const n=e().settings||{};D.openModal({titleHTML:`${V.svg("settings",17)}<span>Sao lưu &amp; Cài đặt hệ thống</span>`,bodyHTML:`
      <div class="settings-section">
        <div class="settings-section-title">Sao lưu &amp; Khôi phục dữ liệu (.json)</div>
        <p class="settings-desc">Tải toàn bộ danh mục, số dư và chứng từ về máy tính dưới dạng file chuẩn JSON hoặc khôi phục lại từ bản sao lưu đã lưu.</p>
        <div class="toolbar-group">
          <button class="btn btn-primary btn-sm" id="mdl-export-json">${V.svg("download",14)} Tải bản sao lưu (.json)</button>
          <label class="btn btn-sm file-btn-label">
            ${V.svg("upload",14)} Khôi phục từ file (.json)
            <input type="file" id="mdl-import-json" accept=".json" class="sr-only" />
          </label>
        </div>
      </div>

      <div class="settings-section settings-section-divider">
        <div class="settings-section-title">Cấu hình cảnh báo tồn kho</div>
        <div class="field w-threshold-field">
          <label class="field-label" for="cfg-min-stock">Ngưỡng cảnh báo tồn tối thiểu mặc định</label>
          <input class="input num" type="number" min="0" step="1" id="cfg-min-stock" value="${n.defaultMinStock??3}" />
          <span class="field-hint">Áp dụng cho các mã hàng không đặt ngưỡng cảnh báo riêng.</span>
        </div>
      </div>`,footerHTML:`
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="cfg-close">Đóng</button>
        <button class="btn btn-primary" id="cfg-save">${V.svg("check",14)} Lưu cài đặt</button>
      </div>`,onMount(r,l){r.querySelector("#mdl-export-json").onclick=()=>va(e()),r.querySelector("#mdl-import-json").onchange=c=>{const u=c.target.files&&c.target.files[0];u&&$a(u,{onRestoreState:o}),c.target.value=""},l.querySelector("#cfg-close").onclick=D.closeModal,l.querySelector("#cfg-save").onclick=()=>{const c=Math.max(0,Number(r.querySelector("#cfg-min-stock").value)||0);D.closeModal(),t({defaultMinStock:c})}}})}const we={dashboard:{title:"Tổng quan & Cảnh báo"},PN:{title:"Phiếu Nhập kho"},PX:{title:"Phiếu Xuất kho"},ops:{title:"Chuyển kho & Kiểm kê"},reports:{title:"Báo cáo N - X - T"},catalog:{title:"Hàng hóa & Danh mục"}},j={state:null,ledger:null,route:"dashboard",viewState:{},storageSource:""};function Rt(){j.ledger=G.replayLedger(j.state)}function _e(e,t,o,a,n){Array.isArray(e.auditLogs)||(e.auditLogs=[]),e.auditLogs.unshift({id:h.uid("log"),timestamp:new Date().toISOString(),actor:e.settings&&e.settings.currentOperator||"Thủ kho",action:t,entityType:o,entityCode:a,summary:n}),e.auditLogs.length>500&&(e.auditLogs=e.auditLogs.slice(0,500))}async function Ge(e,t,o){const a=JSON.parse(JSON.stringify(j.state));e(a),j.state=mt.normalizeState(a),Rt(),o||st(),t&&D.toast(t,"success");const n=await mt.saveState(j.state);if(mt.isServerMode()&&n&&!n.serverOk){D.toast("Cảnh báo: Không kết nối được máy chủ dữ liệu, thay đổi hiện chỉ lưu tạm trên trình duyệt.","error",6e3);return}n&&!n.serverOk&&!n.idbOk&&!n.lsOk&&D.toast("Cảnh báo: Không thể lưu dữ liệu. Vui lòng tải bản sao lưu .json.","error",6e3)}function ka(){let e=0;(j.state.products||[]).forEach(o=>{const a=G.getStockInfo(j.ledger,"ALL",o.id);G.evaluateAlertStatus(o,a.qty,j.state.settings).needsPurchase&&e++});const t=document.getElementById("nav-alert-badge");t&&(t.textContent=String(e),t.style.display=e>0?"inline-block":"none")}function Sa(){document.getElementById("sidebar")?.classList.add("open"),document.getElementById("sidebar-overlay")?.classList.add("open")}function xt(){document.getElementById("sidebar")?.classList.remove("open"),document.getElementById("sidebar-overlay")?.classList.remove("open")}function yt(){return{state:j.state,ledger:j.ledger,viewState:j.viewState,rerender:Ut,rerenderKeepFocus(e,t){Ut();const o=document.getElementById(e);o&&(o.focus(),typeof t=="number"&&typeof o.setSelectionRange=="function"&&o.setSelectionRange(t,t))},mutateState:Ge,pushAudit:_e,navigate(e){j.route=e,xt(),st()},navigateAndOpenDoc(e,t){if(e==="DK"){const a=(j.state.documents||[]).find(r=>r.id===t),n=j.viewState.master&&j.viewState.master.opening||{};j.route="catalog",j.viewState.master={...j.viewState.master,tab:"opening",opening:a?{...n,warehouseId:a.warehouseId}:n},xt(),st();return}e==="CK"||e==="KK"?(j.route="ops",j.viewState.ops={...j.viewState.ops,tab:e}):j.route=e,xt(),st();const o=(j.state.documents||[]).find(a=>a.id===t);o&&ft.openDocumentModal(yt(),e,o)},openStockCard(e,t){ze.openStockCardModal(yt(),e,{warehouseId:t||"ALL",fromDate:h.firstDayOfMonthISO(),toDate:h.todayISO()})},openQuickPNFromProducts(e){const t=j.state.warehouses[0]&&j.state.warehouses[0].id||"",o=e.map(a=>{const n=a.product,r=Number(a.suggestedQty)||1,l=Number(n.refImportPrice)||0;return{id:h.uid("ln"),productId:n.id,qty:r,unitPrice:l,total:Math.round(r*l),note:"",warehouseId:n.defaultWarehouseId||t,locationText:h.formatLocation(n)}});j.route="PN",st(),ft.openDocumentModal(yt(),"PN",null,o)}}}function Ut(){const e=document.getElementById("view-root");if(!e)return;const t=yt(),o=j.route;o==="dashboard"?la.render(e,t):o==="PN"||o==="PX"?ft.render(e,t,o):o==="ops"?ft.renderOps(e,t):o==="reports"?ze.render(e,t):o==="catalog"&&Be.render(e,t,"catalog"),ka()}function st(){const e=we[j.route]||we.dashboard,t=document.getElementById("topbar-title");t&&(t.textContent=e.title),document.querySelectorAll(".nav-btn[data-route]").forEach(o=>{o.classList.toggle("active",o.getAttribute("data-route")===j.route)}),Ut()}async function xa(){if(typeof navigator<"u"&&navigator.storage&&typeof navigator.storage.persist=="function")try{navigator.storage.persist()}catch{}const e=await mt.loadState(Je);j.state=e.state,j.storageSource=e.source,Rt(),document.querySelectorAll(".nav-btn[data-route]").forEach(c=>{c.onclick=()=>{j.route=c.getAttribute("data-route"),xt(),st()}});const t=document.getElementById("mobile-menu-btn");t&&(t.onclick=Sa);const o=document.getElementById("sidebar-overlay");o&&(o.onclick=xt);const a=document.getElementById("modal-close-x");a&&(a.onclick=D.closeModal),document.addEventListener("keydown",c=>{if(c.key==="Escape"){if(D.hasOpenDropdown()){D.closeAllDropdowns();return}const u=document.getElementById("modal-backdrop");u&&!u.classList.contains("hidden")&&D.closeModal()}});const n=document.getElementById("quick-btn-pn");n&&(n.onclick=()=>{j.route="PN",st(),ft.openDocumentModal(yt(),"PN",null)});const r=document.getElementById("quick-btn-px");r&&(r.onclick=()=>{j.route="PX",st(),ft.openDocumentModal(yt(),"PX",null)});const l=document.getElementById("sb-open-settings");l&&(l.onclick=()=>{wa({getState:()=>j.state,onSaveSettings(c){Ge(u=>{u.settings={...u.settings,...c}},"Đã lưu cài đặt.")},async onRestoreState(c,u){ft.clearAllTempDrafts(),Be.clearOpeningTempDraft(),_e(c,"KHÔI PHỤC JSON","BACKUP",u,`Khôi phục dữ liệu từ ${u}`),j.state=c,Rt(),await mt.saveState(j.state,{preBackupPrefix:"pre_restore"}),st(),D.toast("Khôi phục dữ liệu thành công.","success")}})}),st()}function ke(){Ke(document),xa()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",ke):ke();
