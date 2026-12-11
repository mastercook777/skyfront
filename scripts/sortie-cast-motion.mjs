import sharp from 'sharp';
// Independently drawn exposure cels, registered against the original 887px
// portraits. Only loose tips are repainted; never sample or warp raster pixels.
// Five original drawings per character, no interpolated path or moving crown.
const ink='#171513',edge='#241e1c',warm='#392c2a';
const pilot=[
 '<path d="M132 308 Q129 320 112 332 Q140 331 169 319 Q160 343 153 372 Q169 365 187 346 Q177 372 175 402 Q188 394 204 375 L205 307Z" fill="'+ink+'"/><path d="M142 315 Q164 309 181 310 Q158 323 133 327Z M167 345 Q183 325 196 322 Q181 347 160 361Z" fill="'+edge+'"/>',
 '<path d="M132 308 Q123 316 104 323 Q133 333 169 319 Q156 337 143 361 Q164 361 187 346 Q172 363 164 389 Q186 387 204 375 L205 307Z" fill="'+ink+'"/><path d="M141 315 Q162 309 181 310 Q156 324 126 323Z M166 341 Q183 325 196 322 Q178 345 152 354Z" fill="'+edge+'"/>',
 '<path d="M132 308 Q136 328 120 342 Q144 333 169 319 Q167 350 160 382 Q176 369 187 346 Q183 380 185 409 Q197 395 204 375 L205 307Z" fill="'+ink+'"/><path d="M143 317 Q165 309 181 310 Q161 326 136 335Z M171 349 Q183 325 196 322 Q187 351 168 371Z" fill="'+edge+'"/>'
];
const operator=[
 '<path d="M662 500 Q665 521 669 540 Q675 579 638 614 Q671 600 685 559 Q697 610 652 665 Q710 610 710 542 Q708 515 704 500Z" fill="#312725"/><path d="M671 504 Q686 544 676 566 Q669 586 649 605 Q682 583 685 541 L680 505Z" fill="#1b1817"/><path d="M700 500 Q720 537 726 564 Q731 597 696 622 Q718 594 721 568 Q716 534 703 518Z" fill="'+edge+'"/><path d="M688 509 Q702 548 692 586 Q707 550 696 515Z" fill="'+warm+'"/>',
 '<path d="M662 500 Q667 519 674 539 Q690 577 658 616 Q691 600 695 557 Q711 607 678 671 Q725 609 714 542 Q708 515 704 500Z" fill="#312725"/><path d="M671 504 Q691 541 686 567 Q680 586 668 606 Q695 582 690 541 L680 505Z" fill="#1b1817"/><path d="M700 500 Q722 535 734 561 Q747 593 719 623 Q735 594 729 566 Q720 532 703 518Z" fill="'+edge+'"/><path d="M688 509 Q709 547 706 586 Q718 551 696 515Z" fill="'+warm+'"/>',
 '<path d="M662 500 Q663 523 663 542 Q661 577 625 609 Q661 600 677 559 Q681 611 638 656 Q697 611 707 542 Q708 515 704 500Z" fill="#312725"/><path d="M671 504 Q683 543 666 567 Q657 587 635 602 Q670 581 679 541 L680 505Z" fill="#1b1817"/><path d="M700 500 Q714 538 715 564 Q716 597 682 616 Q707 589 711 568 Q709 534 703 518Z" fill="'+edge+'"/><path d="M688 509 Q700 548 685 585 Q700 553 696 515Z" fill="'+warm+'"/>'
];
// Two explicitly drawn in-between exposures, not a morph between extremes.
const pilotMid=[
 '<path d="M132 308 Q126 318 108 327 Q137 332 169 319 Q158 340 148 366 Q166 363 187 346 Q175 368 169 396 Q187 390 204 375 L205 307Z" fill="'+ink+'"/><path d="M141 315 Q163 309 181 310 Q157 323 130 325Z M167 343 Q183 325 196 322 Q180 346 156 358Z" fill="'+edge+'"/>',
 '<path d="M132 308 Q133 324 116 337 Q142 332 169 319 Q164 347 157 377 Q173 367 187 346 Q180 376 180 405 Q193 394 204 375 L205 307Z" fill="'+ink+'"/><path d="M142 316 Q164 309 181 310 Q160 325 135 331Z M169 347 Q183 325 196 322 Q184 349 164 366Z" fill="'+edge+'"/>'
];
const operatorMid=[
 '<path d="M662 500 Q666 520 672 539 Q682 578 648 615 Q682 600 690 558 Q704 608 665 668 Q717 610 712 542 Q708 515 704 500Z" fill="#312725"/><path d="M671 504 Q688 543 681 566 Q675 586 658 605 Q689 583 687 541 L680 505Z" fill="#1b1817"/><path d="M700 500 Q721 536 730 562 Q739 595 708 622 Q727 594 725 567 Q718 533 703 518Z" fill="'+edge+'"/><path d="M688 509 Q705 548 699 586 Q712 551 696 515Z" fill="'+warm+'"/>',
 '<path d="M662 500 Q664 522 666 541 Q668 578 631 612 Q666 600 681 559 Q689 611 645 660 Q704 611 709 542 Q708 515 704 500Z" fill="#312725"/><path d="M671 504 Q685 543 671 567 Q663 586 642 604 Q676 582 682 541 L680 505Z" fill="#1b1817"/><path d="M700 500 Q717 538 720 564 Q724 597 689 619 Q713 592 716 568 Q713 534 703 518Z" fill="'+edge+'"/><path d="M688 509 Q701 548 688 585 Q704 552 696 515Z" fill="'+warm+'"/>'
];
// The upper root remains the original raster. The mask never reaches the
// Operator's cheek/jaw. Fade ONLY the new ink at its stationary root seam.
const masks=['<path d="M0 315 H201 V411 H0Z" fill="white"/>','<path d="M640 521 H800 V675 H615 V570 L640 530Z" fill="white"/>'];
const rootFade=index=>'<defs><linearGradient id="root" gradientUnits="userSpaceOnUse" x1="0" y1="'+(index===0?307:500)+'" x2="0" y2="'+(index===0?315:521)+'"><stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/></linearGradient></defs><rect width="887" height="887" fill="url(#root)"/>';
const svg=body=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="887" height="887" viewBox="0 0 887 887">'+body+'</svg>');
// Draw at original registration then uniformly resize. All other portrait
// pixels are identical between exposures. Output a lossless five-cell strip.
export async function buildHairAtlas(cel,index,output){
 const source=await sharp(cel).ensureAlpha().composite([{input:svg(masks[index]),blend:'dest-out'}]).png().toBuffer();
 const frames=[];
 const main=index===0?pilot:operator,mid=index===0?pilotMid:operatorMid;
 for(const drawing of [main[0],mid[0],main[1],mid[1],main[2]]){
  const overlay=await sharp(svg(drawing)).ensureAlpha().composite([{input:svg(rootFade(index)),blend:'dest-in'}]).png().toBuffer();
  const frame=await sharp(source).composite([{input:overlay}]).png().toBuffer();
  frames.push(await sharp(frame).resize(600,600).png().toBuffer());
 }
 await sharp({create:{width:3000,height:600,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(frames.map((input,i)=>({input,left:600*i,top:0}))).webp({lossless:true}).toFile(output);
}
