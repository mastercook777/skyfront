export type Surface = OffscreenCanvas | HTMLCanvasElement;
export type Cel = (seconds:number)=>Surface;
export type Ink = ImageBitmap | HTMLImageElement;
export type Request = {frame:number, rose?:boolean, strong?:boolean, ink?:ImageBitmap};
export type Reply = {frame:number, bitmap:ImageBitmap};
