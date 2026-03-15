interface OrderLevel {
    price: number;
    size: number;
    count: number;
}
interface OrderSnapshot {
    coin: string;
    time: number;
    bids: OrderLevel[];
    asks: OrderLevel[];
}
interface Book3DOptions {
    wsUrl?: string;
    coin?: string;
    width?: number;
    height?: number;
    bidColor?: string;
    askColor?: string;
    maxRows?: number;
    maxLevels?: number;
    heightScale?: number;
    backgroundColor?: string;
}
interface Book3DController {
    pause(): void;
    resume(): void;
    destroy(): void;
    resetView(): void;
}

declare function create3DBook(container: HTMLElement, options?: Book3DOptions): Book3DController;

export { type Book3DController, type Book3DOptions, type OrderLevel, type OrderSnapshot, create3DBook };
