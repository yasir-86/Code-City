'use strict';
const icons={
 edit:'M4 16L16 4l4 4L8 20H4zM13 7l4 4M4 20h16',
 room:'M3 21h18M6 21V4h12v17M14 12h1',
 ride:'M5 16V6q0-3 7-3t7 3v10q0 2-2 2H7q-2 0-2-2M5 11h14M9 14h.1m6 0h.1M9 18l-3 3m9-3 3 3',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13l-2 2 2 2m5-4 2 2-2 2',
 tree:'M4 4v14h5M4 9h5M10 6h10v6H10zM10 15h10v6H10z',
 copy:'M8 8h12v13H8zM4 16H3V3h12v2',
 wide:'M9 3H3v6M15 21h6v-6M3 3l7 7m11 11-7-7',
 search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 gear:'M3 6h8m4 0h6M3 18h3m4 0h11M11 4h4v4h-4zM6 16h4v4H6zM3 12h13m4 0h1M16 10h4v4h-4z',
 folder:'M2 6V4h8l3 3h9v13H2V6M2 10h20',
 city:'M2 21h20M4 21V9h5v12M9 21V3h6v18M15 21V12h5v9',
 road:'M3 21L8 3M21 21L16 3M12 4v3m0 4v3m0 4v3',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
 reset:'M4 6v6h6M4 12a8 8 0 1 1 2 6',
 focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 jump:'M14 3h7v7M21 3L10 14M10 5H4v15h15v-6',
 panel:'M2 4h20v16H2zM15 4v16'
};
for(const n of document.querySelectorAll('[data-icon]')){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');
 for(const [key,val] of Object.entries({viewBox:'0 0 24 24',width:17,height:17,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))svg.setAttribute(key,val);
 p.setAttribute('d',icons[n.dataset.icon]);svg.append(p);n.prepend(svg)
}
