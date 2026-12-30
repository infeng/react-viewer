# react-viewer

[![NPM version][npm-image]][npm-url] [![CI](https://github.com/infeng/react-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/infeng/react-viewer/actions/workflows/ci.yml) [![codecov](https://codecov.io/gh/infeng/react-viewer/branch/master/graph/badge.svg)](https://codecov.io/gh/infeng/react-viewer)
> react image viewer.

## Introduction

Because I can`t be comfortable using [viewerjs](https://github.com/fengyuanchen/viewerjs) in react, so I created react-viewer to replace it.

## Installation

> react >= 16.8.0 | react-dom >= 16.8.0

```bash
npm install react-viewer --save
```

## Usage

```javascript
import * as React from 'react';
import Viewer from 'react-viewer';

function App() {
  const [ visible, setVisible ] = React.useState(false);

  return (
    <div>
      <button onClick={() => { setVisible(true); } }>show</button>
      <Viewer
      visible={visible}
      onClose={() => { setVisible(false); } }
      images={[{src: '', alt: ''}]}
      />
    </div>
  );
}
```

## Next.js (client-only)

`react-viewer` uses browser DOM APIs and must be loaded with SSR disabled. In the
Next.js App Router, put the dynamic import in a Client Component:

```tsx
'use client';

import dynamic from 'next/dynamic';

const ReactViewer = dynamic(
  () => import('react-viewer').then((mod) => mod.default),
  { ssr: false },
);

export default function Viewer() {
  return (
    <ReactViewer
      visible={true}
      onClose={() => {}}
      images={[{src: ''}]}
    />
  );
}
```

The Pages Router uses the same dynamic import but does not require the
`'use client'` directive. Direct server rendering is not supported in `3.x`.

## Props

| props        | type         | default | description                 | required |
|--------------|--------------|---------|-----------------------------|----------|
| visible      | boolean      |  false  | Viewer visible             | true |
| onClose      | function       |  -      | Specify a function that will be called when Visible close   | true |
| images       | [ImageDecorator](#imagedecorator)[]     | []      | image source array | true  |
| activeIndex  | number       | 0       | active image index | false |
| zIndex       | number       | 1000    | Viewer css z-index | false |
| container    | HTMLElement  | null    | set parent node(inline mode) | false |
| drag         | boolean      | true    | whether to drag image | false |
| attribute    | boolean      | true    | whether to show image attribute | false |
| zoomable     | boolean      | true    | whether to show 'zoom' button | false |
| rotatable    | boolean      | true    | whether to show 'rotate' button | false |
| scalable     | boolean      | true    | whether to show 'scale' button | false |
| onMaskClick  | (e) => void  |   -     | callback function when mask is clicked | false |
| onImagesClick  | (e) => void  |   -     | callback function when over images is clicked but not move | false |
| downloadable     | boolean      |  false  | whether to show 'download' | false |
| noClose      | boolean      |  false  | to not render close button | false |
| noNavbar     | boolean      |  false  | to not render the navbar | false |
| noToolbar    | boolean      |  false  | to not render the toolbar | false |
| noImgDetails | boolean      |  false  | to not render image detail (WxH) | false |
| noTransition | boolean      | false | disable viewer fade, image transform and thumbnail transitions | false |
| noFooter     | boolean      |  false  | to not render the entire footer | false |
| changeable   | boolean      |  true   | whether to show change buttons  | false |
| customToolbar | (defaultToolbarConfigs: [ToolbarConfig](#toolbarconfig)[]) => ToolbarConfig[] | - | customize the toolbar | false |
| zoomSpeed    | number       | 0.05    | zoom speed | false |
| defaultSize    | [ViewerImageSize](#viewerimagesize) | - | default image size | false |
| defaultImg    | [ViewerDefaultImg](#viewerdefaultimg) | - | fallback shown when an image fails to load | false |
| disableKeyboardSupport | boolean | false | disable keyboard support | false |
| noResetZoomAfterChange | boolean | false | preserve zoom after image change | false |
| noLimitInitializationSize | boolean | false | no limit image initialization size | false |
| defaultScale | number | 1 | set default scale | false |
| onLoad | (image: [ImageDecorator](#imagedecorator), index: number) => void | - | called when the active image loads | false |
| onError | (image: [ImageDecorator](#imagedecorator), index: number) => void | - | called when the active image fails to load | false |
| onChange | (activeImage: [ImageDecorator](#imagedecorator), index: number) => void | - | callback when image change | false |
| loop         | boolean      |  true   | whether enable image loop | false |
| disableMouseZoom   | boolean      |  false   | whether disable mouse zoom | false |
| downloadInNewWindow | boolean | false | whether to download in a new window | false |
| className   | string    |  -  | customized CSS class | false |
| showTotal   | boolean    |  true  | whether to display the total number and range | false |
| totalName | string | 'of' | total image separator name | false | 
| maxScale   | number    |  -  | maximum scaling | false |
| minScale   | number    |  0.1  | minimum scaling | false |
| exportFileName | string | 'exportFile' | customize download's filename | false |

### ImageDecorator

| props       | type         | default | description                 | required |
|-------------|--------------|---------|-----------------------------|----------|
| src  | string  |  -  | image source | true |
| alt  | string  |  -  | image description | false |
| downloadUrl  | string  |  -  | image download URL | false |
| defaultSize  | [ViewerImageSize](#viewerimagesize)  |  -  | image size | false |

### ViewerImageSize

| props       | type         | default | description                 | required |
|-------------|--------------|---------|-----------------------------|----------|
| width  | number  |  -  | image width | true |
| height  | number  |  -  | image height | true |

### ViewerDefaultImg

| props       | type         | default | description                 | required |
|-------------|--------------|---------|-----------------------------|----------|
| src  | string  |  -  | image source | true |
| width  | number  |  -  | image width | false |
| height  | number  |  -  | image height | false |

### ToolbarConfig

| props       | type         | default | description                 | required |
|-------------|--------------|---------|-----------------------------|----------|
| key  | string  |  -  | tool key | true |
| render  | React.ReactNode  |  -  | tool render | false |
| onClick  | function  |  -  | callback function when action is clicked | false |

To keep only selected built-in controls, filter the configurations passed to
`customToolbar`. The `key` values are stable and avoid depending on numeric
`actionType` values:

```tsx
<Viewer
  visible={visible}
  onClose={() => setVisible(false)}
  images={images}
  customToolbar={(toolbars) =>
    toolbars.filter(({ key }) => key === 'zoomIn' || key === 'zoomOut')
  }
/>
```

The returned array also controls the left-to-right order. For example, put
zoom out before zoom in while preserving the remaining controls and their
built-in actions:

```tsx
<Viewer
  visible={visible}
  onClose={() => setVisible(false)}
  images={images}
  customToolbar={(toolbars) => [
    ...toolbars.filter(({ key }) => key === 'zoomOut'),
    ...toolbars.filter(({ key }) => key === 'zoomIn'),
    ...toolbars.filter(({ key }) => key !== 'zoomOut' && key !== 'zoomIn'),
  ]}
/>
```

Keep the original configuration objects so their `actionType` values are
preserved. Options such as `zoomable={false}` still hide the corresponding
controls.

### Localizing the image counter

Use `totalName` to change the separator between the current image number and
the total. For example, this displays `1 / 3` for the first of three images:

```tsx
<Viewer
  visible={visible}
  onClose={() => setVisible(false)}
  images={images}
  totalName="/"
/>
```

`totalName="de"` displays `1 de 3`. The counter is visible by default;
`showTotal={false}` hides it. It is part of the image attribute row, so
`attribute={false}`, `noToolbar`, or `noFooter` also hides it.

## Inline mode with a React ref

The `container` prop expects a mounted DOM element (`HTMLElement`), not a
React ref object. A callback ref stored in state works without a separate
`ReactDOM.render` call. Render the viewer only after the container is ready:

```tsx
function InlineViewer({ images }: { images: { src: string; alt?: string }[] }) {
  const [container, setContainer] = React.useState<HTMLDivElement | null>(null);

  return (
    <>
      <div ref={setContainer} style={{ width: 600, height: 400 }} />
      {container && (
        <Viewer visible images={images} container={container} noClose />
      )}
    </>
  );
}
```

Give the container an appropriate size. The viewer is rendered inside that
element instead of attaching a modal to the document body.

## Customize the backdrop

Pass a custom `className` and scope a CSS rule to that viewer's mask:

```tsx
<Viewer
  visible={visible}
  images={images}
  onClose={() => setVisible(false)}
  className="viewer-tinted"
/>
```

```css
.viewer-tinted .react-viewer-mask {
  background-color: rgba(20, 40, 60, 0.35);
}
```

Use `background-color: transparent` for a transparent backdrop. This changes
only the appearance; the modal still intercepts interaction with the page
behind it. Use inline mode when the viewer should be confined to a container.

## Style the main image or one toolbar button

Use `className` to scope styles to one viewer. The main image has the class
`react-viewer-image`. Each toolbar button exposes its configuration key as
`data-key`.

```tsx
<Viewer
  visible={visible}
  images={images}
  onClose={() => setVisible(false)}
  className="photo-preview"
  customToolbar={(tools) => [
    ...tools,
    { key: 'test', render: 'Test', onClick: (image) => console.log(image.alt) },
  ]}
/>
```

```css
/* Leave the thumbnails sharp. */
.photo-preview .react-viewer-image {
  filter: blur(3px);
}

/* Style only the added button. */
.photo-preview .react-viewer-toolbar [data-key="test"] {
  background-color: #00665a;
  width: 56px;
}
```

Use either rule independently. To style a built-in button, substitute
its key, such as `zoomIn`, and omit `customToolbar`.

## Failed images

When an image URL fails to load, the viewer displays “Unable to load image.”
unless `defaultImg` supplies a fallback. The navigation and close controls remain
available, so users can continue to another image.

Use `onLoad` and `onError` to track the active image. Both receive the
original image descriptor and its zero-based index.

```tsx
<Viewer
  visible={visible}
  images={images}
  onClose={() => setVisible(false)}
  onLoad={(image, index) => console.log('Loaded', index, image.alt)}
  onError={(image, index) => console.warn('Failed', index, image.alt)}
/>
```

Each completed request fires one callback, including cache hits. Resetting
or reopening the viewer starts a new request. A failed request fires
`onError` even when `defaultImg` is shown. Thumbnails, fallback images and
requests superseded by navigation or closing the viewer are ignored.

## Keyboard support

- `Esc`: Close viewer.
- `←`: View the previous image.
- `→`: View the next image.
- `↑`: Zoom in the image.
- `↓`: Zoom out the image.
- `Ctrl + 1`: Reset the image.
- `Ctrl + ←`: Rotate left the image.
- `Ctrl + →`: Rotate right the image.

## License

MIT

[npm-image]: https://badge.fury.io/js/react-viewer.svg
[npm-url]: https://npmjs.org/package/react-viewer
