export function boardMetrics(width:number,height:number,zoom:number) {
  const h=Math.max(32,Math.min(132,(height-44)/4,(width-60)/6*440/335))*zoom;
  const w=h*335/440;
  return {cardWidth:w,cardHeight:h,contentWidth:Math.max(width,w*6+60),contentHeight:Math.max(height,h*4+44)};
}
