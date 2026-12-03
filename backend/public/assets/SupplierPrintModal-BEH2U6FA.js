import{j as t,b as R}from"./index-CeKXOZFh.js";import{z as D,a as c,h as P,m as $,n as W,o as A,I as F,X as E}from"./vendor-icons-C7i4cu_3.js";import{f as G,r as M,a as l,B as _,b as T,d as H}from"./BillMasterShell-9TlfFipx.js";const n="#164e1c",S="#dff7b8",k=D.forwardRef(({bill:e,supplier:o,settings:r={}},x)=>{if(!e)return null;const a=e.supplierId&&typeof e.supplierId=="object"?e.supplierId:o&&typeof o=="object"?o:e.supplier&&typeof e.supplier=="object"?e.supplier:null,w=e.supplierName||(a==null?void 0:a.name)||(typeof e.supplierId=="string"&&(o!=null&&o.name)?o.name:"")||"",f=e.supplierPhone||(a==null?void 0:a.phone)||(typeof e.supplierId=="string"&&(o!=null&&o.phone)?o.phone:"")||"",h=G(e.transactionDate||e.createdAt),m=M(e,"தக்காளி பெரிய பெட்டி"),p=Number(e.grossTotal)||Number(e.totalAmount)||m.reduce((d,I)=>d+(Number(I.amount)||0),0),s=e.deductions||{},g=Number(s.commission)||0,u=Number(s.gate)||0,b=Number(s.coolie)||0,N=Number(s.rent)||0,v=e.previousBalance!==void 0&&e.previousBalance!==null?Number(e.previousBalance):e.oldBalance!==void 0?Number(e.oldBalance):Number(s.debit)||0,y=e.totalPayable!==void 0&&e.totalPayable!==null?Number(e.totalPayable):e.netPayable!==void 0?Number(e.netPayable):Math.max(0,p-(g+u+b+N)+v),j=Number(e.amountPaid)||0,z=e.remainingBalance!==void 0&&e.remainingBalance!==null?Number(e.remainingBalance):e.newBalance!==void 0?Number(e.newBalance):Math.round((y-j)*100)/100,i=t.jsxs("div",{style:{margin:"5px 8px 0 8px",border:`1.8px solid ${n}`,borderRadius:"10px",overflow:"hidden",backgroundColor:"#ffffff"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:"24px",borderBottom:`1.2px solid ${n}`,boxSizing:"border-box"},children:[t.jsx("div",{style:{width:"72.5%",backgroundColor:S,borderRight:`1.8px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"12.5px",fontWeight:800,color:"#0f172a",boxSizing:"border-box"},children:"மொத்தத் தொகை (Gross Total) :"}),t.jsx("div",{style:{width:"27.5%",display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:"14px",fontFamily:"Inter, system-ui, sans-serif",fontSize:"15.5px",fontWeight:700,color:"#0f172a",boxSizing:"border-box"},children:l(p)})]}),t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:"23px",borderBottom:`1.2px solid ${n}`,boxSizing:"border-box"},children:[t.jsxs("div",{style:{width:"46%",borderRight:`1.8px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 12px 0 10px",boxSizing:"border-box"},children:[t.jsx("span",{style:{fontSize:"12px",fontWeight:800,color:"#0f172a"},children:"கமிஷன் :"}),t.jsx("span",{style:{fontFamily:"Inter, system-ui, sans-serif",fontSize:"14.5px",fontWeight:700,color:"#0f172a"},children:l(g,{zeroAsDash:!0})})]}),t.jsxs("div",{style:{width:"54%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 14px 0 10px",boxSizing:"border-box"},children:[t.jsx("span",{style:{fontSize:"12px",fontWeight:800,color:"#0f172a"},children:"கேட் :"}),t.jsx("span",{style:{fontFamily:"Inter, system-ui, sans-serif",fontSize:"14.5px",fontWeight:700,color:"#0f172a"},children:l(u,{zeroAsDash:!0})})]})]}),t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:"23px",borderBottom:`1.2px solid ${n}`,boxSizing:"border-box"},children:[t.jsxs("div",{style:{width:"46%",borderRight:`1.8px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 12px 0 10px",boxSizing:"border-box"},children:[t.jsx("span",{style:{fontSize:"12px",fontWeight:800,color:"#0f172a"},children:"கூலி :"}),t.jsx("span",{style:{fontFamily:"Inter, system-ui, sans-serif",fontSize:"14.5px",fontWeight:700,color:"#0f172a"},children:l(b,{zeroAsDash:!0})})]}),t.jsxs("div",{style:{width:"54%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 14px 0 10px",boxSizing:"border-box"},children:[t.jsx("span",{style:{fontSize:"12px",fontWeight:800,color:"#0f172a"},children:"வாடகை :"}),t.jsx("span",{style:{fontFamily:"Inter, system-ui, sans-serif",fontSize:"14.5px",fontWeight:700,color:"#0f172a"},children:l(N,{zeroAsDash:!0})})]})]}),t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:"23px",borderBottom:`1.2px solid ${n}`,boxSizing:"border-box"},children:[t.jsx("div",{style:{width:"72.5%",borderRight:`1.8px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"flex-start",paddingLeft:"10px",fontSize:"12px",fontWeight:800,color:"#0f172a",boxSizing:"border-box"},children:"பற்று (முன் பாக்கி) :"}),t.jsx("div",{style:{width:"27.5%",display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:"14px",fontFamily:"Inter, system-ui, sans-serif",fontSize:"15.5px",fontWeight:700,color:"#0f172a",boxSizing:"border-box"},children:l(v,{zeroAsDash:!0})})]}),t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:"27px",borderBottom:`1.2px solid ${n}`,boxSizing:"border-box"},children:[t.jsx("div",{style:{width:"72.5%",backgroundColor:S,borderRight:`1.8px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"16px",fontWeight:800,color:"#0f172a",boxSizing:"border-box"},children:"மொத்தம் :"}),t.jsx("div",{style:{width:"27.5%",display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:"14px",fontFamily:"Inter, system-ui, sans-serif",fontSize:"17px",fontWeight:800,color:"#0f172a",boxSizing:"border-box"},children:l(y)})]}),t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:"27px",boxSizing:"border-box"},children:[t.jsx("div",{style:{width:"26%",backgroundColor:S,borderRight:`1.2px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"12.5px",fontWeight:800,color:"#0f172a",boxSizing:"border-box"},children:"கொடுத்தது :"}),t.jsx("div",{style:{width:"23%",borderRight:`1.8px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:"10px",fontFamily:"Inter, system-ui, sans-serif",fontSize:"15px",fontWeight:700,color:"#15803d",boxSizing:"border-box"},children:j>0?l(j):"0"}),t.jsx("div",{style:{width:"23.5%",backgroundColor:S,borderRight:`1.2px solid ${n}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"12.5px",fontWeight:800,color:"#0f172a",boxSizing:"border-box"},children:"மீதி பாக்கி :"}),t.jsx("div",{style:{width:"27.5%",display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:"14px",fontFamily:"Inter, system-ui, sans-serif",fontSize:"16px",fontWeight:800,color:"#dc2626",boxSizing:"border-box"},children:l(z)})]})]});return t.jsx(_,{ref:x,id:"supplier-printable-bill",className:"supplier-bill-canvas",settings:r,partyName:w,partyPhone:f,dateFormatted:h,items:m,defaultItemDesc:"தக்காளி பெரிய பெட்டி",padNumber:"54",padNumberColor:"#dc2626",summarySection:i})});k.displayName="SupplierBillPad";const Y=({isOpen:e,onClose:o,bill:r,supplier:x})=>{const{settings:a,fetchSettings:w}=R(),f=c.useRef(),h=c.useRef(),[m,p]=c.useState(!1),[s,g]=c.useState(!1),[u,b]=c.useState("");if(c.useEffect(()=>{e&&typeof w=="function"&&w()},[e]),c.useEffect(()=>{const i=d=>{h.current&&!h.current.contains(d.target)&&p(!1)};return m&&document.addEventListener("mousedown",i),()=>{document.removeEventListener("mousedown",i)}},[m]),!e||!r)return null;const v=(i=>{if(!i)return"";const d=new Date(i);return`${d.getDate().toString().padStart(2,"0")}-${(d.getMonth()+1).toString().padStart(2,"0")}-${d.getFullYear()}`})(r.transactionDate||r.createdAt),y=()=>{p(!1),window.print()},j=async()=>{var B;if(p(!1),!f.current)return;g(!0);const i=(r.supplierName||((B=r.supplierId)==null?void 0:B.name)||(x==null?void 0:x.name)||"Supplier").trim().replace(/[\/\s]+/g,"_").replace(/[^a-zA-Z0-9_\-\u0B80-\u0BFF]/g,""),d=v.replace(/[\/\s]/g,"-"),I=`Deva_Supplier_Bill_${i}_${d}.png`;await H(f.current,{filename:I,targetWidthPx:522,targetHeightPx:739,pixelRatio:4,shareTitle:`Supplier Bill - ${i}`,shareText:`Supplier Bill - ${i} (${(a==null?void 0:a.storeName)||"தேவா & கோ"})`,onStatusChange:C=>{b(C),C&&setTimeout(()=>b(""),4e3)}}),g(!1)},z=t.jsxs("div",{className:"supplier-modal-portal fixed inset-0 z-50 overflow-y-auto",children:[t.jsxs("div",{className:"supplier-modal-wrap flex min-h-screen items-center justify-center p-2 sm:p-4",children:[t.jsx("div",{className:"fixed inset-0 bg-slate-900/60 backdrop-blur-xs no-print",onClick:o}),t.jsxs("div",{className:"supplier-modal-card relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-4",children:[t.jsxs("div",{className:"no-print flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200",children:[t.jsxs("div",{className:"flex items-center gap-2",children:[t.jsx(P,{className:"w-5 h-5 text-forest-700"}),t.jsx("span",{className:"font-bold text-slate-800 text-sm font-tamil",children:"விவசாயி பில் அச்சிடு (Supplier Bill A5 Print)"})]}),t.jsxs("div",{className:"flex items-center gap-2",children:[u&&t.jsx("span",{className:"text-[11px] font-bold text-forest-700 bg-forest-50 border border-forest-200/80 px-2.5 py-1 rounded-lg",children:u}),t.jsxs("div",{className:"relative inline-flex items-stretch shadow-xs rounded-xl",ref:h,children:[t.jsxs("button",{type:"button",onClick:y,className:"flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-forest-600 hover:bg-forest-700 text-white rounded-l-xl text-xs font-bold shadow-md shadow-forest-600/25 transition-all cursor-pointer active:scale-95",title:"Browser Print Preview (A5 - Exactly 1 Sheet)",children:[t.jsx(P,{className:"w-4 h-4"}),t.jsx("span",{children:"அச்சிடு (Print A5)"})]}),t.jsx("button",{type:"button",onClick:()=>p(!m),className:"px-2 py-2 bg-forest-700 hover:bg-forest-800 text-white rounded-r-xl border-l border-forest-500/50 shadow-md shadow-forest-600/25 transition-all cursor-pointer",title:"Print & Download Options",children:t.jsx($,{className:`w-3.5 h-3.5 transition-transform duration-200 ${m?"rotate-180":""}`})}),m&&t.jsxs("div",{className:"absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95",onClick:i=>i.stopPropagation(),children:[t.jsxs("button",{type:"button",onClick:y,className:"w-full text-left px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer transition-colors",children:[t.jsx(W,{className:"w-4 h-4 text-slate-600"}),t.jsxs("div",{children:[t.jsx("div",{className:"font-bold",children:"Browser Print Preview"}),t.jsx("div",{className:"text-[10px] text-slate-500 font-normal",children:"A5 portrait (strictly 1 single sheet)"})]})]}),t.jsxs("button",{type:"button",onClick:j,disabled:s,className:"w-full text-left px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer transition-colors disabled:opacity-50",children:[s?t.jsx(A,{className:"w-4 h-4 text-forest-600 animate-spin"}):t.jsx(F,{className:"w-4 h-4 text-forest-600"}),t.jsxs("div",{children:[t.jsx("div",{className:"font-bold text-forest-700",children:"Download Bill Image"}),t.jsx("div",{className:"text-[10px] text-slate-500 font-normal",children:s?"Generating PNG...":"High-resolution A5 PNG (1-click)"})]})]})]})]}),t.jsx("button",{type:"button",onClick:o,className:"p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer",title:"Close",children:t.jsx(E,{className:"w-5 h-5"})})]})]}),t.jsx("div",{className:"supplier-modal-body p-3 sm:p-6 overflow-x-auto flex justify-start sm:justify-center bg-slate-100/60",children:t.jsx(k,{ref:f,bill:r,supplier:x||(r==null?void 0:r.supplierId),settings:a})})]})]}),t.jsx("style",{children:`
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
          .supplier-modal-portal {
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
          .supplier-modal-wrap {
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
          .supplier-modal-card {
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
          .supplier-modal-body {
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
          #supplier-printable-bill {
            position: static !important;
            margin: auto !important;
            width: 138mm !important;
            height: 195.4mm !important;
            max-width: 138mm !important;
            max-height: 195.4mm !important;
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
      `})]});return T.createPortal(z,document.body)};export{Y as S};
