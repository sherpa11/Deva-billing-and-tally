import{j as t,b as D}from"./index-BbFghdOJ.js";import{z as R,a as d,i as k,n as A,o as $,p as E,I as F,X as W}from"./vendor-icons-Cfp3qBbk.js";import{r as _,d as M}from"./billImageDownload-DHEd04RK.js";import{f as G,r as L,a as T,b as y,B as H}from"./BillMasterShell-DpN7GeZt.js";const N="#164e1c",O="#dff7b8",z=R.forwardRef(({bill:e,buyer:o,settings:a={}},p)=>{if(!e)return null;const r=e.buyerId&&typeof e.buyerId=="object"?e.buyerId:o&&typeof o=="object"?o:e.buyer&&typeof e.buyer=="object"?e.buyer:null,w=e.buyerName||(r==null?void 0:r.name)||(typeof e.buyerId=="string"&&(o!=null&&o.name)?o.name:"")||"",h=e.buyerPhone||(r==null?void 0:r.phone)||(typeof e.buyerId=="string"&&(o!=null&&o.phone)?o.phone:"")||"",x=G(e.transactionDate||e.date||e.createdAt),m=L(e),l=T(e,"தக்காளி பெரிய பெட்டி"),c=Number(e.billAmount)||Number(e.totalAmount)||l.reduce((n,b)=>n+(Number(b.amount)||0),0),u=Number(e.oldBalance)||Number(e.previousBalance)||0,g=Math.round((c+u)*100)/100,f=Number(e.amountPaid)||0,B=e.newBalance!==void 0&&e.newBalance!==null?Number(e.newBalance):Math.round((g-f)*100)/100,v=[{label:"இன்றைய மொத்தம் :",value:y(c),highlight:!1,height:"24px",valueColor:"#0f172a",fontSize:"15.5px",fontWeight:700},{label:"முன் பாக்கி :",value:y(u,{zeroAsDash:!0}),highlight:!1,height:"22px",valueColor:"#0f172a",fontSize:"14.5px",fontWeight:700},{label:"மொத்தம் :",value:y(g),highlight:!0,height:"25px",valueColor:"#0f172a",fontSize:"17px",fontWeight:800,labelFontSize:"14.5px"},{label:"வரவு :",value:f>0?y(f):"0",highlight:!1,height:"22px",valueColor:"#15803d",fontSize:"15.5px",fontWeight:700},{label:"மொத்த பாக்கி :",value:y(B),highlight:!0,height:"26px",valueColor:"#dc2626",fontSize:"17px",fontWeight:800,labelFontSize:"14.5px"}],j=t.jsx("div",{style:{margin:"5px 4px 0 4px",border:`1.5px solid ${N}`,borderRadius:"8px",overflow:"hidden",backgroundColor:"#ffffff"},children:v.map((n,b)=>t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:n.height,backgroundColor:n.highlight?O:"#ffffff",borderBottom:b<v.length-1?`1.2px solid ${N}`:"none",boxSizing:"border-box"},children:[t.jsx("div",{style:{width:"64.5%",borderRight:`1.5px solid ${N}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:n.labelFontSize||"13px",fontWeight:700,color:"#0f172a",padding:"0 8px",boxSizing:"border-box"},children:n.label}),t.jsx("div",{style:{width:"35.5%",display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:"14px",fontFamily:"Inter, system-ui, sans-serif",fontSize:n.fontSize,fontWeight:n.fontWeight,color:n.valueColor,letterSpacing:"-0.2px",boxSizing:"border-box"},children:n.value})]},n.label))});return t.jsx(H,{ref:p,id:"buyer-printable-bill",className:"buyer-bill-canvas",settings:a,billNumberLabel:m,partyName:w,partyPhone:h,dateFormatted:x,items:l,defaultItemDesc:"தக்காளி பெட்டி",summarySection:j})});z.displayName="BuyerBillPad";const J=({isOpen:e,onClose:o,bill:a,buyer:p})=>{const{settings:r,fetchSettings:w}=D(),h=d.useRef(),x=d.useRef(),[m,l]=d.useState(!1),[c,u]=d.useState(!1),[g,f]=d.useState("");if(d.useEffect(()=>{e&&typeof w=="function"&&w()},[e]),d.useEffect(()=>{const i=s=>{x.current&&!x.current.contains(s.target)&&l(!1)};return m&&document.addEventListener("mousedown",i),()=>{document.removeEventListener("mousedown",i)}},[m]),!e||!a)return null;const v=(i=>{if(!i)return"";const s=new Date(i);return`${s.getDate().toString().padStart(2,"0")}-${(s.getMonth()+1).toString().padStart(2,"0")}-${s.getFullYear()}`})(a.transactionDate||a.date||a.createdAt),j=()=>{l(!1),window.print()},n=async()=>{if(l(!1),!h.current)return;u(!0);const i=a.buyerId&&typeof a.buyerId=="object"?a.buyerId:p&&typeof p=="object"?p:null,s=(a.buyerName||(i==null?void 0:i.name)||"Buyer").trim().replace(/[\/\s]+/g,"_").replace(/[^a-zA-Z0-9_\-\u0B80-\u0BFF]/g,""),S=a.billNumber||a.transactionNumber||"",C=v.replace(/[\/\s]/g,"-"),P=`Deva_Buyer_Bill_${s}${S?`_${S}`:""}_${C}.png`;await M(h.current,{filename:P,targetWidthPx:544,targetHeightPx:771,pixelRatio:4,shareTitle:`Buyer Bill - ${s}`,shareText:`Buyer Bill - ${s} (${(r==null?void 0:r.storeName)||"தேவா & கோ"})`,onStatusChange:I=>{f(I),I&&setTimeout(()=>f(""),4e3)}}),u(!1)},b=t.jsxs("div",{className:"buyer-modal-portal fixed inset-0 z-50 overflow-y-auto",children:[t.jsxs("div",{className:"buyer-modal-wrap flex min-h-screen items-center justify-center p-2 sm:p-4",children:[t.jsx("div",{className:"fixed inset-0 bg-slate-900/60 backdrop-blur-xs no-print",onClick:o}),t.jsxs("div",{className:"buyer-modal-card relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-4",children:[t.jsxs("div",{className:"no-print flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200",children:[t.jsxs("div",{className:"flex items-center gap-2",children:[t.jsx(k,{className:"w-5 h-5 text-forest-700"}),t.jsx("span",{className:"font-bold text-slate-800 text-sm font-tamil",children:"வாடிக்கையாளர் பில் அச்சிடு (Buyer Bill A5 Print)"})]}),t.jsxs("div",{className:"flex items-center gap-2",children:[g&&t.jsx("span",{className:"text-[11px] font-bold text-forest-700 bg-forest-50 border border-forest-200/80 px-2.5 py-1 rounded-lg",children:g}),t.jsxs("div",{className:"relative inline-flex items-stretch shadow-xs rounded-xl",ref:x,children:[t.jsxs("button",{type:"button",onClick:j,className:"flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-forest-600 hover:bg-forest-700 text-white rounded-l-xl text-xs font-bold shadow-md shadow-forest-600/25 transition-all cursor-pointer active:scale-95",title:"Browser Print Preview (A5 - Exactly 1 Sheet)",children:[t.jsx(k,{className:"w-4 h-4"}),t.jsx("span",{children:"அச்சிடு (Print A5)"})]}),t.jsx("button",{type:"button",onClick:()=>l(!m),className:"px-2 py-2 bg-forest-700 hover:bg-forest-800 text-white rounded-r-xl border-l border-forest-500/50 shadow-md shadow-forest-600/25 transition-all cursor-pointer",title:"Print & Download Options",children:t.jsx(A,{className:`w-3.5 h-3.5 transition-transform duration-200 ${m?"rotate-180":""}`})}),m&&t.jsxs("div",{className:"absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95",onClick:i=>i.stopPropagation(),children:[t.jsxs("button",{type:"button",onClick:j,className:"w-full text-left px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer transition-colors",children:[t.jsx($,{className:"w-4 h-4 text-slate-600"}),t.jsxs("div",{children:[t.jsx("div",{className:"font-bold",children:"Browser Print Preview"}),t.jsx("div",{className:"text-[10px] text-slate-500 font-normal",children:"A5 portrait (strictly 1 single sheet)"})]})]}),t.jsxs("button",{type:"button",onClick:n,disabled:c,className:"w-full text-left px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer transition-colors disabled:opacity-50",children:[c?t.jsx(E,{className:"w-4 h-4 text-forest-600 animate-spin"}):t.jsx(F,{className:"w-4 h-4 text-forest-600"}),t.jsxs("div",{children:[t.jsx("div",{className:"font-bold text-forest-700",children:"Download Bill Image"}),t.jsx("div",{className:"text-[10px] text-slate-500 font-normal",children:c?"Generating PNG...":"High-resolution A5 PNG (1-click)"})]})]})]})]}),t.jsx("button",{type:"button",onClick:o,className:"p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer",title:"Close",children:t.jsx(W,{className:"w-5 h-5"})})]})]}),t.jsx("div",{className:"buyer-modal-body p-3 sm:p-6 overflow-x-auto flex justify-start sm:justify-center bg-slate-100/60",children:t.jsx(z,{ref:h,bill:a,buyer:p||(a==null?void 0:a.buyerId),settings:r})})]})]}),t.jsx("style",{children:`
        @media print {
          @page {
            size: A5 portrait !important;
            margin: 0 !important;
          }
          *, *:before, *:after {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html, body {
            width: 148mm !important;
            height: 210mm !important;
            max-width: 148mm !important;
            max-height: 210mm !important;
            min-height: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            background: #ffffff !important;
          }
          /* Completely hide entire main application tree */
          #root {
            display: none !important;
          }
          .no-print {
            display: none !important;
          }
          .buyer-modal-portal {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 148mm !important;
            height: 210mm !important;
            max-height: 210mm !important;
            overflow: hidden !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          .buyer-modal-wrap {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            min-height: 0 !important;
            padding: 0 !important;
            margin: 0 auto !important;
            width: 148mm !important;
            height: 210mm !important;
            max-height: 210mm !important;
            overflow: hidden !important;
          }
          .buyer-modal-card {
            position: static !important;
            width: 148mm !important;
            height: 210mm !important;
            max-height: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: #ffffff !important;
            overflow: hidden !important;
          }
          .buyer-modal-body {
            position: static !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            overflow: hidden !important;
            width: 148mm !important;
            height: 210mm !important;
            max-height: 210mm !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
          }
          #buyer-printable-bill {
            position: static !important;
            margin: auto !important;
            width: 144mm !important;
            min-width: 144mm !important;
            height: 204mm !important;
            min-height: 204mm !important;
            max-width: 144mm !important;
            max-height: 204mm !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
            page-break-before: avoid !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
            break-before: avoid !important;
            break-after: avoid !important;
            break-inside: avoid !important;
            overflow: hidden !important;
          }
        }
      `})]});return _.createPortal(b,document.body)};export{J as B};
