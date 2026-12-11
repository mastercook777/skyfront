import sharp from 'sharp';
// Independently drawn exposure cels, registered against the original 887px
// portraits. Only loose tips are repainted; never sample or warp raster pixels.
// Three original drawings per character, no interpolated path or moving crown.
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
const masks=['<path d="M0 309 H201 V411 H0Z" fill="white"/>','<path d="M615 501 H800 V675 H615Z" fill="white"/>'];
const svg=body=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="887" height="887" viewBox="0 0 887 887">'+body+'</svg>');
// Draw at original registration then uniformly resize. All other portrait
// pixels are identical between exposures. Output a lossless three-cell strip.
export async function buildHairAtlas(cel,index,output){
 const source=await sharp(cel).ensureAlpha().composite([{input:svg(masks[index]),blend:'dest-out'}]).png().toBuffer();
 const frames=[];
 for(const drawing of (index===0?pilot:operator)){
  const frame=await sharp(source).composite([{input:svg(drawing)}]).png().toBuffer();
  frames.push(await sharp(frame).resize(600,600).png().toBuffer());
 }
 await sharp({create:{width:1800,height:600,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(frames.map((input,i)=>({input,left:600*i,top:0}))).webp({lossless:true}).toFile(output);
}
