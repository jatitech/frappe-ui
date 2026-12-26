export interface ScrollAreaProps {
  /** Which scrollbars to render. */
  orientation?: 'vertical' | 'horizontal' | 'both'
  /** Idle delay (ms) before the thumb fades out. */
  scrollHideDelay?: number
  /** Extra classes for the scrolling viewport (e.g. padding). */
  viewportClass?: string
}

export interface ScrollBarProps {
  /** Which axis this bar scrolls. */
  orientation?: 'vertical' | 'horizontal'
  /** The scroll area's root, watched for pointer activity. */
  scrollArea?: HTMLElement
  /** The scrolling element, watched for scrolling. */
  viewport?: HTMLElement
  /** Idle delay (ms) before the thumb fades out. */
  scrollHideDelay: number
}

export interface ScrollAreaExposed {
  /** The element that actually scrolls. Null until mounted. */
  viewportElement: HTMLElement | null
}
