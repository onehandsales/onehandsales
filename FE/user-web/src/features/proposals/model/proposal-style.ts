export type ProposalTheme="Classic"|"Cover"|"Splash";
export type ProposalColor={hex:string;alpha:number};
export type ProposalStyle={theme:ProposalTheme;title:ProposalColor;headerText:ProposalColor;bodyText:ProposalColor;background:ProposalColor;border:ProposalColor;borderWidth:number;image:File|null;imageHidden:boolean;customTitle:boolean;customHeader:boolean};
// 기능 : 관찰된 초기 헤더와 별도 본문색을 새 문서에 복사한다.
export function initialProposalStyle():ProposalStyle{return {theme:"Classic",title:{hex:"34383A",alpha:100},headerText:{hex:"34383A",alpha:100},bodyText:{hex:"00120E",alpha:100},background:{hex:"FFFFFF",alpha:100},border:{hex:"E6EBEB",alpha:100},borderWidth:1,image:null,imageHidden:false,customTitle:false,customHeader:false};}
// 기능 : 스타일 객체와 색 값을 분리하되 불변 로컬 파일은 같은 참조로 보존한다.
export function copyProposalStyle(style:ProposalStyle):ProposalStyle{return {...style,title:{...style.title},headerText:{...style.headerText},bodyText:{...style.bodyText},background:{...style.background},border:{...style.border}};}
// 기능 : 명시한 Hex/알파 목 범위만 허용하고 0을 기본값으로 바꾸지 않는다.
export function proposalColor(hex:string,alpha:string|number):ProposalColor{const value=hex.replace(/^#/,"");if(!/^[\da-f]{6}$/i.test(value)||String(alpha).trim()===""||!Number.isFinite(Number(alpha))||Number(alpha)<0||Number(alpha)>100)throw new Error("Use six Hex digits and alpha from 0 to 100.");return {hex:value.toUpperCase(),alpha:Number(alpha)};}
// 기능 : 유효한 색 값을 CSS RGBA로 변환한다.
export function proposalCssColor(value:ProposalColor){return `rgba(${parseInt(value.hex.slice(0,2),16)}, ${parseInt(value.hex.slice(2,4),16)}, ${parseInt(value.hex.slice(4,6),16)}, ${value.alpha/100})`;}
// 기능 : 실제 결과를 본 테마만 적용하고 직접 지정한 색과 파일은 보존한다.
export function proposalTheme(style:ProposalStyle,theme:ProposalTheme):ProposalStyle{const next=copyProposalStyle(style);next.theme=theme;if(!next.customTitle)next.title={hex:theme==="Classic"?"34383A":"00120E",alpha:100};if(!next.customHeader)next.headerText={hex:theme==="Classic"?"34383A":"00120E",alpha:100};return next;}
// 기능 : 외부 변경 경계에서도 테마·색·테두리·로컬 파일 제한을 확인한다.
export function validateProposalStyle(input:ProposalStyle){if(!["Classic","Cover","Splash"].includes(input.theme))throw new Error("This theme's layout is unavailable.");const style=copyProposalStyle(input);for(const field of ["title","headerText","bodyText","background","border"] as const)style[field]=proposalColor(input[field].hex,input[field].alpha);if(!Number.isInteger(style.borderWidth)||style.borderWidth<0||style.borderWidth>10)throw new Error("Use a border width from 0 to 10.");if(style.image&&(!["image/png","image/jpeg","image/webp"].includes(style.image.type)||!style.image.size||style.image.size>2*1024*1024))throw new Error("Choose a PNG, JPEG or WebP image up to 2 MB (local preview limit).");return style;}

// 기능 : 파일 참조와 모든 스타일 값을 비교해 실제 차이가 없는 초안을 해제한다.
export function sameProposalStyle(a:ProposalStyle,b:ProposalStyle){return a.theme===b.theme&&a.image===b.image&&a.imageHidden===b.imageHidden&&a.borderWidth===b.borderWidth&&a.customTitle===b.customTitle&&a.customHeader===b.customHeader&&(["title","headerText","bodyText","background","border"] as const).every(field=>a[field].hex===b[field].hex&&a[field].alpha===b[field].alpha);}
