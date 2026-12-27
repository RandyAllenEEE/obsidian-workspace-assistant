export interface RibbonElement {
    id: string; // usually name/aria-label
    name: string;
    icon?: string;
    visible: boolean;
    order: number;
    // Reference to DOM element for manipulation
    element?: HTMLElement;
}
