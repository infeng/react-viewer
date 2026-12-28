import Viewer from '../index';
import ViewerCanvas from '../ViewerCanvas';
import ViewerProps from '../ViewerProps';
import { configure, mount } from 'enzyme';
import * as Adapter from 'enzyme-adapter-react-16';
import * as React from 'react';
import { act } from 'react-dom/test-utils';
const img2 = require('../../demo/images/landscape2.jpg');
const img = require('../../demo/images/landscape.jpg');

configure({ adapter: new Adapter() });

function $$(className) {
  return document.body.querySelectorAll(className);
}

function restoreProperty(target, property, descriptor) {
  if (descriptor) {
    Object.defineProperty(target, property, descriptor);
  } else {
    delete target[property];
  }
}

interface ViewerTesterProps {
  hasContainer?: boolean;
  onChangeImages?: () => ViewerProps['images'];
}

class ViewerTester extends React.Component<ViewerTesterProps & ViewerProps, any> {
  static defaultProps = {
    hasContainer: false,
  };

  container: any;

  constructor(props) {
    super(props);

    this.state = {
      visible: false,
      activeIndex: 0,
      images: props.images || [{
        src: img,
        alt: 'lake',
        downloadUrl: '',
      }, {
        src: img2,
        alt: 'mountain',
        downloadUrl: '',
      }],
    };
  }

  handleOpen = () => {
    this.setState({
      visible: true,
    });
  }

  handleChangeActiveIndex = () => {
    this.setState({
      activeIndex: 1,
    });
  }

  handleChangeImages = () => {
    if (this.props.onChangeImages) {
      this.setState({
        images: this.props.onChangeImages(),
      });
    }
  }

  render() {
    const { hasContainer, images, onChangeImages, ...viewerProps } = this.props;

    return (
      <div>
        <button id="viewer-tester-open-btn" onClick={this.handleOpen}>open viewer</button>
        <button id="viewer-tester-change-btn" onClick={this.handleChangeActiveIndex}>change active index</button>
        <button id="viewer-tester-change-images-btn" onClick={this.handleChangeImages}>change images</button>
        <div id="container" ref={ref => { this.container = ref; }} style={{ width: '150px', height: '150px' }}></div>
        <Viewer
          visible={this.state.visible}
          images={this.state.images}
          activeIndex={this.state.activeIndex}
          container={hasContainer ? this.container : false}
          onClose={() => { this.setState({ visible: false }); }}
          {...viewerProps}
        />
      </div>
    );
  }
}

const EventEmitter = require('wolfy87-eventemitter');

const FAILED_IMG = 'fail_img';

let getImageSize = () => {
  return 100;
};

function setGetImageSize(newFunc) {
  getImageSize = newFunc;
}

class MockImage {
  source = '';
  width = 0;
  height = 0;
  ee = new EventEmitter();
  constructor() {
    this.ee.defineEvents(['load', 'error']);
  }

  set src(value: string) {
    this.source = value;
    this.width = this.height = getImageSize();
    if (this.source === FAILED_IMG) {
      this.ee.emitEvent('error');
    } else {
      this.ee.emitEvent('load');
    }
  }

  set onerror(ev) {
    this.ee.addListener('error', ev);
  }

  set onload(ev) {
    this.ee.addListener('load', ev);
  }

  addEventListener(event, callback) {
    this.ee.addListener(event, callback);
  }

  get src() {
    return this.source;
  }
}

declare const global: any;

global.Image = MockImage;

function triggerMouseEvent(node, eventType, x = 0, y = 0) {
  const clickEvent = new MouseEvent(eventType, {
    clientX: x,
    clientY: y,
    view: window,
    bubbles: true,
    cancelable: true,
  });
  node.dispatchEvent(clickEvent);
}

function triggerWheel(node, eventType, deltaY, x = 0, y = 0) {
  const wheelEvent = new WheelEvent(eventType, {
    clientX: x,
    clientY: y,
    view: window,
    bubbles: true,
    cancelable: true,
    deltaY,
  });
  node.dispatchEvent(wheelEvent);
}

function triggerKeyboard(node, eventType, keyCode, ctrlKey = false) {
  const wheelEvent = new KeyboardEvent(eventType, {
    view: window,
    bubbles: true,
    cancelable: true,
    keyCode: keyCode,
    ctrlKey,
  } as any);
  node.dispatchEvent(wheelEvent);
}

function getTransformValue(transform) {
  const translateXReg = /translateX\((.+)px\)(?= translateY)/;
  const translateYReg = /translateY\((.+)px\)/;
  const rotateReg = /rotate\((.+)deg\)/;
  const scaleXReg = /scaleX\((.+)\) /;
  const scaleYReg = /scaleY\((.+)\)/;
  const translateX = transform.match(translateXReg)[1];
  const translateY = transform.match(translateYReg)[1];
  const rotate = transform.match(rotateReg)[1];
  const scaleX = transform.match(scaleXReg)[1];
  const scaleY = transform.match(scaleYReg)[1];
  return {
    translateX,
    translateY,
    rotate,
    scaleX,
    scaleY,
  };
}

jest.useFakeTimers();

let wrapper = null;

interface ViewerHelperNewOptions extends ViewerProps, ViewerTesterProps { }

class ViewerHelper {
  new(props: ViewerHelperNewOptions = {}) {
    if (wrapper) {
      wrapper.unmount();
    }
    wrapper = mount(<ViewerTester {...props} />);
  }

  open() {
    wrapper.find('#viewer-tester-open-btn').simulate('click');
    this.skipAnimation();
  }

  skipAnimation() {
    jest.advanceTimersByTime(2000);
  }
}

const viewerHelper = new ViewerHelper();

describe('Viewer', () => {
  it('open and close', () => {
    viewerHelper.new();
    viewerHelper.open();

    expect($$('img.react-viewer-image')).toHaveLength(1);

    $$('.react-viewer-close')[0].click();

    viewerHelper.skipAnimation();

    wrapper.find('.react-viewer').simulate('transitionend');

    expect($$('.react-viewer')[0].style.display).toBe('none');
  });

  it('disables all viewer transitions and closes immediately when requested', () => {
    viewerHelper.new({ noTransition: true });
    viewerHelper.open();
    expect($$('.react-viewer-transition')).toHaveLength(0);
    expect($$('.react-viewer-image-transition')).toHaveLength(0);
    expect($$('.react-viewer-list-transition')).toHaveLength(0);
    wrapper.find('.react-viewer-close').simulate('click');
    expect($$('.react-viewer')[0].style.display).toBe('none');
    viewerHelper.open();
    expect($$('.react-viewer')[0].style.display).toBe('block');
    wrapper.setProps({ noTransition: false });
    expect($$('.react-viewer-transition')).toHaveLength(1);
    expect($$('.react-viewer-image-transition')).toHaveLength(1);
    expect($$('.react-viewer-list-transition')).toHaveLength(1);
  });

  it('hides the closed viewer when no transitionend event arrives', () => {
    viewerHelper.new();
    viewerHelper.open();
    wrapper.find('.react-viewer-close').simulate('click');
    viewerHelper.skipAnimation();
    expect($$('.react-viewer')[0].style.display).toBe('none');
  });

  it('does not let an old close timer hide a reopened viewer', () => {
    viewerHelper.new();
    viewerHelper.open();
    wrapper.find('.react-viewer-close').simulate('click');
    wrapper.find('#viewer-tester-open-btn').simulate('click');
    viewerHelper.skipAnimation();
    expect($$('.react-viewer')[0].style.display).toBe('block');
    expect($$('.react-viewer')[0].style.opacity).toBe('1');
  });

  it('waits for the configured opacity transition before fallback cleanup', () => {
    viewerHelper.new();
    viewerHelper.open();
    const viewer = $$('.react-viewer')[0] as HTMLElement;
    // This legacy jsdom does not implement CSS transition properties.
    const computedStyle = window.getComputedStyle;
    const styleSpy = jest.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      if (element === viewer) {
        return { getPropertyValue: (property) => ({
          'transition-property': 'transform, opacity',
          'transition-duration': '100ms, 0.6s',
          'transition-delay': '0.1s',
        }[property] || '') } as CSSStyleDeclaration;
      }
      return computedStyle(element);
    });
    try {
      wrapper.find('.react-viewer-close').simulate('click');
    } finally {
      styleSpy.mockRestore();
    }
    expect(viewer.style.pointerEvents).toBe('none');
    act(() => { jest.advanceTimersByTime(700); });
    expect(viewer.style.display).toBe('block');
    act(() => { jest.advanceTimersByTime(50); });
    expect(viewer.style.display).toBe('none');
  });

  it('only finishes closing for the root opacity transition', () => {
    viewerHelper.new();
    viewerHelper.open();
    const viewer = $$('.react-viewer')[0] as HTMLElement;
    wrapper.find('.react-viewer-close').simulate('click');
    wrapper.find('.react-viewer').simulate('transitionend', {
      target: $$('.react-viewer-footer')[0], currentTarget: viewer, propertyName: 'opacity',
    });
    expect(viewer.style.display).toBe('block');
    wrapper.find('.react-viewer').simulate('transitionend', {
      target: viewer, currentTarget: viewer, propertyName: 'transform',
    });
    expect(viewer.style.display).toBe('block');
    wrapper.find('.react-viewer').simulate('transitionend', {
      target: viewer, currentTarget: viewer, propertyName: 'opacity',
    });
    expect(viewer.style.display).toBe('none');
  });

  it('removes its portal container after repeated mounts and unmounts', () => {
    const originalChildren = Array.from(document.body.children);
    for (let cycle = 0; cycle < 3; cycle++) {
      const viewer = mount(<Viewer visible={true} images={[{ src: img }]} />);
      expect(document.body.children.length).toBe(originalChildren.length + 1);
      viewer.unmount();
      expect(Array.from(document.body.children)).toEqual(originalChildren);
    }
  });

  it('removes its portal container even when never opened', () => {
    const originalChildren = Array.from(document.body.children);
    const viewer = mount(<Viewer visible={false} />);
    viewer.unmount();
    expect(Array.from(document.body.children)).toEqual(originalChildren);
  });

  it('preserves custom containers without adding an unused body container', () => {
    const container = document.createElement('section');
    document.body.appendChild(container);
    const originalChildren = Array.from(document.body.children);
    const viewer = mount(<Viewer visible={true} images={[{ src: img }]} container={container} />);
    try {
      expect(container.querySelector('.react-viewer')).not.toBeNull();
      expect(Array.from(document.body.children)).toEqual(originalChildren);
    } finally {
      viewer.unmount();
      expect(container.parentNode).toBe(document.body);
      expect(container.children.length).toBe(0);
      document.body.removeChild(container);
    }
  });

  it('cleans up only its own portal when switching between containers', () => {
    const container = document.createElement('section');
    const otherContainer = document.createElement('section');
    document.body.appendChild(container);
    document.body.appendChild(otherContainer);
    const originalChildren = Array.from(document.body.children);
    const viewer = mount(<Viewer visible={true} images={[{ src: img }]} />);
    const ownedContainer = document.body.lastElementChild;
    try {
      viewer.setProps({ container });
      expect(ownedContainer.parentNode).toBeNull();
      expect(container.querySelector('.react-viewer')).not.toBeNull();
      viewer.setProps({ container: otherContainer });
      expect(container.children.length).toBe(0);
      expect(otherContainer.querySelector('.react-viewer')).not.toBeNull();
      viewer.setProps({ container: null });
      expect(ownedContainer.parentNode).toBe(document.body);
      expect(ownedContainer.querySelector('.react-viewer')).not.toBeNull();
      expect(otherContainer.children.length).toBe(0);
    } finally {
      viewer.unmount();
      expect(Array.from(document.body.children)).toEqual(originalChildren);
      document.body.removeChild(container);
      document.body.removeChild(otherContainer);
    }
  });

  it('exposes viewer controls to keyboard users', () => {
    viewerHelper.new();
    viewerHelper.open();

    const nextButton = $$('li[data-key=next]')[0] as HTMLElement;
    expect(nextButton.getAttribute('role')).toBe('button');
    expect(nextButton.getAttribute('tabindex')).toBe('0');
    expect(nextButton.getAttribute('aria-label')).toBe('Next image');
    triggerKeyboard(nextButton, 'keydown', 13);
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('mountain');

    const firstThumbnail = $$('.react-viewer-list li')[0] as HTMLElement;
    expect(firstThumbnail.getAttribute('role')).toBe('button');
    expect(firstThumbnail.getAttribute('tabindex')).toBe('0');
    expect(firstThumbnail.getAttribute('aria-label')).toBe('View lake');
    triggerKeyboard(firstThumbnail, 'keydown', 32);
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('lake');

    const closeButton = $$('.react-viewer-close')[0] as HTMLElement;
    expect(closeButton.getAttribute('role')).toBe('button');
    expect(closeButton.getAttribute('tabindex')).toBe('0');
    expect(closeButton.getAttribute('aria-label')).toBe('Close viewer');
    triggerKeyboard(closeButton, 'keydown', 13);
    viewerHelper.skipAnimation();
    wrapper.find('.react-viewer').simulate('transitionend');
    expect($$('.react-viewer')[0].style.display).toBe('none');
  });

  it('does not render or reserve space for the footer', () => {
    viewerHelper.new({ noFooter: true });
    viewerHelper.open();

    expect($$('.react-viewer-footer')).toHaveLength(0);
    const image = $$('img.react-viewer-image')[0] as HTMLImageElement;
    const transform = getTransformValue(image.style.transform);
    const imageCenter = parseFloat(transform.translateY) + parseFloat(image.style.height) / 2;
    expect(imageCenter).toBeCloseTo(window.innerHeight / 2);
  });

  it('render with no navbar', () => {
    viewerHelper.new({ noNavbar: true });
    viewerHelper.open();

    expect($$('.react-viewer-navbar')).toHaveLength(0);
  });

  it('render with no toolbar', () => {
    viewerHelper.new({ noToolbar: true });
    viewerHelper.open();

    expect($$('.react-viewer-toolbar')).toHaveLength(0);
  });

  it('render with no attribute', () => {
    viewerHelper.new({ attribute: false });
    viewerHelper.open();

    expect($$('.react-viewer-attribute')).toHaveLength(0);
  });

  it('render with no img details', () => {
    viewerHelper.new({ noImgDetails: true });
    viewerHelper.open();

    expect($$('.react-viewer-img-details')).toHaveLength(0);
  });

  it('render with no zoom rotate scale change toolbar button', () => {
    viewerHelper.new({
      zoomable: false,
      rotatable: false,
      scalable: false,
      changeable: false,
    });
    viewerHelper.open();

    expect($$('.react-viewer-icon-zoomIn')).toHaveLength(0);
    expect($$('.react-viewer-icon-zoomOut')).toHaveLength(0);
    expect($$('.react-viewer-icon-rotateLeft')).toHaveLength(0);
    expect($$('.react-viewer-icon-rotateRight')).toHaveLength(0);
    expect($$('.react-viewer-icon-scaleX')).toHaveLength(0);
    expect($$('.react-viewer-icon-scaleY')).toHaveLength(0);
    expect($$('.react-viewer-icon-prev')).toHaveLength(0);
    expect($$('.react-viewer-icon-next')).toHaveLength(0);
  });

  it('change active index success', () => {
    viewerHelper.new();
    viewerHelper.open();

    wrapper.find('#viewer-tester-change-btn').simulate('click');
    viewerHelper.skipAnimation();

    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('mountain');
  });

  it('custom toolbar', () => {
    const handleClick = jest.fn();
    viewerHelper.new({
      customToolbar: toolbars => {
        return toolbars.concat([{
          key: 'test',
          render: <div id="c">C</div>,
          onClick: handleClick,
        }]);
      },
    });
    viewerHelper.open();

    expect($$('li[data-key=test]')).toHaveLength(1);

    $$('li[data-key=test]')[0].click();

    expect(handleClick).toBeCalledWith(
      expect.objectContaining({
        alt: 'lake',
        downloadUrl: expect.anything(),
        src: expect.any(String),
      }),
    );
  });

  it('handle mask click', () => {
    const handleMaskClick = jest.fn();
    viewerHelper.new({
      onMaskClick: handleMaskClick,
    });
    viewerHelper.open();

    const canvas = $$('.react-viewer-canvas')[0];
    triggerMouseEvent(canvas, 'mousedown');

    expect(handleMaskClick).toBeCalledWith(expect.anything());
  });

  it('move image with mouse move', () => {
    viewerHelper.new();
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    const oldTransform = imgNode.style.transform;

    const canvas = $$('.react-viewer-canvas')[0];
    triggerMouseEvent(canvas, 'mousedown');

    triggerMouseEvent(document, 'mousemove', 50, 50);

    viewerHelper.skipAnimation();

    const newTransform = imgNode.style.transform;

    const oldTransformValue = getTransformValue(oldTransform);
    const newTransformValue = getTransformValue(newTransform);

    expect(newTransformValue.translateX - oldTransformValue.translateX).toBe(50);
    expect(newTransformValue.translateY - oldTransformValue.translateY).toBe(50);
  });

  it('change active image with prev and next button', () => {
    viewerHelper.new();
    viewerHelper.open();

    $$('li[data-key=next]')[0].click();
    $$('li[data-key=next]')[0].click();
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('lake');

    $$('li[data-key=prev]')[0].click();
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('mountain');
  });

  it('rotate image', () => {
    viewerHelper.new();
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    $$('li[data-key=rotateRight]')[0].click();

    expect(getTransformValue(imgNode.style.transform).rotate).toBe('90');

    $$('li[data-key=rotateLeft]')[0].click();

    expect(getTransformValue(imgNode.style.transform).rotate).toBe('0');
  });

  it('scale image', () => {
    viewerHelper.new();
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    $$('li[data-key=scaleX]')[0].click();

    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('-1');

    $$('li[data-key=scaleY]')[0].click();

    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('-1');
  });

  it('zoom image', () => {
    viewerHelper.new();
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    $$('li[data-key=zoomIn]')[0].click();

    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1.05');

    $$('li[data-key=zoomOut]')[0].click();

    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1');
  });

  it('mouse wheel', () => {
    viewerHelper.new();
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    const viewer = $$('.react-viewer')[0];

    triggerWheel(viewer, 'wheel', -1);

    viewerHelper.skipAnimation();

    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1.05');

    triggerWheel(viewer, 'wheel', 1);

    viewerHelper.skipAnimation();

    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1');
  });

  it('disable mouse wheel', () => {
    viewerHelper.new({
      disableMouseZoom: true,
    });
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    const viewer = $$('.react-viewer')[0];

    triggerWheel(viewer, 'wheel', -1);

    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1');
  });

  it('can not drag', () => {
    viewerHelper.new({
      drag: false,
    });
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    const oldTransform = imgNode.style.transform;

    const canvas = $$('.react-viewer-canvas')[0];
    triggerMouseEvent(canvas, 'mousedown');

    triggerMouseEvent(canvas, 'mousemove', 50, 50);

    const newTransform = imgNode.style.transform;

    const oldTransformValue = getTransformValue(oldTransform);
    const newTransformValue = getTransformValue(newTransform);

    expect(newTransformValue.translateX - oldTransformValue.translateX).toBe(0);
    expect(newTransformValue.translateY - oldTransformValue.translateY).toBe(0);
  });

  it('change active image with nav', () => {
    viewerHelper.new({});
    viewerHelper.open();

    const navList = $$('.react-viewer-list')[0];

    navList.children[1].click();

    viewerHelper.skipAnimation();

    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('mountain');
  });

  it('render witch container', () => {
    viewerHelper.new({
      hasContainer: true,
    });

    viewerHelper.open();

    viewerHelper.skipAnimation();

    expect(wrapper.find('.react-viewer-inline')).toHaveLength(1);
  });

  it('uses the inline container height while loading', () => {
    const container = document.createElement('div');
    const canvas = mount(
      <ViewerCanvas
        prefixCls="react-viewer"
        imgSrc=""
        visible={true}
        width={0}
        height={0}
        top={0}
        left={0}
        rotate={0}
        onChangeImgState={jest.fn()}
        onResize={jest.fn()}
        zIndex={1005}
        scaleX={1}
        scaleY={1}
        loading={true}
        drag={true}
        container={container}
        onCanvasMouseDown={jest.fn()}
      />,
    );

    expect(canvas.find('.react-viewer-canvas').childAt(0).prop('style')).toEqual(
      expect.objectContaining({ height: '100%' }),
    );
    canvas.unmount();
  });

  it('binds drag events to the inline container document', () => {
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const ownerDocument = iframe.contentDocument;
    const container = ownerDocument.createElement('div');
    ownerDocument.body.appendChild(container);
    const addEventListener = jest.spyOn(ownerDocument, 'addEventListener');
    const handleChangeImgState = jest.fn();
    const canvas = mount(
      <ViewerCanvas
        prefixCls="react-viewer"
        imgSrc="image.jpg"
        visible={true}
        width={100}
        height={100}
        top={10}
        left={20}
        rotate={0}
        onChangeImgState={handleChangeImgState}
        onResize={jest.fn()}
        zIndex={1005}
        scaleX={1}
        scaleY={1}
        loading={false}
        drag={true}
        container={container}
        onCanvasMouseDown={jest.fn()}
      />,
    );
    expect(addEventListener).toHaveBeenCalledWith('mousemove', expect.any(Function), false);
    canvas.unmount();
    addEventListener.mockRestore();
    document.body.removeChild(iframe);
  });

  it('restores existing body styles after closing', () => {
    document.body.style.overflowX = 'hidden';
    document.body.style.overflowY = 'scroll';
    document.body.style.paddingRight = '7px';
    viewerHelper.new();
    viewerHelper.open();

    expect(document.body.style.overflow).toBe('hidden');
    $$('.react-viewer-close')[0].click();
    viewerHelper.skipAnimation();
    wrapper.find('.react-viewer').simulate('transitionend');

    expect(document.body.style.overflowX).toBe('hidden');
    expect(document.body.style.overflowY).toBe('scroll');
    expect(document.body.style.paddingRight).toBe('7px');
    document.body.style.overflowX = '';
    document.body.style.overflowY = '';
    document.body.style.paddingRight = '';
  });

  it('preserves body padding for overlay scrollbars', () => {
    const originalPaddingRight = document.body.style.paddingRight;
    const originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    const originalClientWidth = Object.getOwnPropertyDescriptor(document.documentElement, 'clientWidth');
    const originalScrollHeight = Object.getOwnPropertyDescriptor(document.body, 'scrollHeight');
    const originalClientHeight = Object.getOwnPropertyDescriptor(document.body, 'clientHeight');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 });
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1000 });
    Object.defineProperty(document.body, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(document.body, 'clientHeight', { configurable: true, value: 500 });
    let overlayViewer = null;

    try {
      document.body.style.paddingRight = '7px';
      overlayViewer = mount(<Viewer visible={true} images={[{ src: img }]} />);

      expect(document.body.style.paddingRight).toBe('7px');
    } finally {
      if (overlayViewer) {
        overlayViewer.unmount();
      }
      document.body.style.paddingRight = originalPaddingRight;
      restoreProperty(window, 'innerWidth', originalInnerWidth);
      restoreProperty(document.documentElement, 'clientWidth', originalClientWidth);
      restoreProperty(document.body, 'scrollHeight', originalScrollHeight);
      restoreProperty(document.body, 'clientHeight', originalClientHeight);
    }
  });

  it('adds the measured scrollbar width to existing body padding', () => {
    const originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    const originalClientWidth = Object.getOwnPropertyDescriptor(document.documentElement, 'clientWidth');
    const originalScrollHeight = Object.getOwnPropertyDescriptor(document.body, 'scrollHeight');
    const originalClientHeight = Object.getOwnPropertyDescriptor(document.body, 'clientHeight');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 });
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 980 });
    Object.defineProperty(document.body, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(document.body, 'clientHeight', { configurable: true, value: 500 });
    let scrollbarViewer = null;

    try {
      document.body.style.paddingRight = '7px';
      scrollbarViewer = mount(<Viewer visible={true} images={[{ src: img }]} />);

      expect(document.body.style.paddingRight).toBe('27px');
    } finally {
      if (scrollbarViewer) {
        scrollbarViewer.unmount();
      }
      document.body.style.paddingRight = '';
      restoreProperty(window, 'innerWidth', originalInnerWidth);
      restoreProperty(document.documentElement, 'clientWidth', originalClientWidth);
      restoreProperty(document.body, 'scrollHeight', originalScrollHeight);
      restoreProperty(document.body, 'clientHeight', originalClientHeight);
    }
  });

  it('reset image', () => {
    viewerHelper.new();
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    const oldTransformValue = getTransformValue(imgNode.style.transform);

    $$('li[data-key=zoomIn]')[0].click();
    $$('li[data-key=reset]')[0].click();

    imgNode = $$('img.react-viewer-image')[0];
    const newTransformValue = getTransformValue(imgNode.style.transform);

    expect(oldTransformValue.scaleX - newTransformValue.scaleX).toBe(0);
  });

  it('download', () => {
    viewerHelper.new({
      downloadable: true,
    });
    viewerHelper.open();

    $$('li[data-key=download]')[0].click();
  });

  it('keyboard support', () => {
    viewerHelper.new();
    viewerHelper.open();

    // close
    triggerKeyboard(document, 'keydown', 27);
    viewerHelper.skipAnimation();
    wrapper.find('.react-viewer').simulate('transitionend');
    expect($$('.react-viewer')[0].style.display).toBe('none');
    viewerHelper.open();

    // prev
    triggerKeyboard(document, 'keydown', 37);
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('mountain');

    // next
    triggerKeyboard(document, 'keydown', 39);
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('lake');

    let imgNode = $$('img.react-viewer-image')[0];

    // zoomIn
    triggerKeyboard(document, 'keydown', 38);
    viewerHelper.skipAnimation();
    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1.05');

    // zoomOut
    triggerKeyboard(document, 'keydown', 40);
    viewerHelper.skipAnimation();
    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1');

    // rotateLeft
    triggerKeyboard(document, 'keydown', 37, true);
    viewerHelper.skipAnimation();
    expect(getTransformValue(imgNode.style.transform).rotate).toBe('-90');

    // rotateRight
    triggerKeyboard(document, 'keydown', 39, true);
    viewerHelper.skipAnimation();
    expect(getTransformValue(imgNode.style.transform).rotate).toBe('0');

    // reset
    triggerKeyboard(document, 'keydown', 39, true);
    viewerHelper.skipAnimation();
    triggerKeyboard(document, 'keydown', 49, true);
    viewerHelper.skipAnimation();
    imgNode = $$('img.react-viewer-image')[0];
    expect(getTransformValue(imgNode.style.transform).rotate).toBe('0');
  });

  it('set default size', () => {
    viewerHelper.new({
      downloadable: true,
      defaultSize: {
        width: 100,
        height: 100,
      },
      images: [{
        src: img,
        alt: 'lake',
        downloadUrl: '',
      }, {
        src: img2,
        alt: 'mountain',
        downloadUrl: '',
        defaultSize: {
          width: 200,
          height: 200,
        },
      }],
    });
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];
    expect(imgNode.style.width).toBe('100px');
    expect(imgNode.style.width).toBe('100px');

    $$('li[data-key=next]')[0].click();
    viewerHelper.skipAnimation();
    imgNode = $$('img.react-viewer-image')[0];
    expect(imgNode.style.width).toBe('200px');
    expect(imgNode.style.width).toBe('200px');
  });

  it('reports cached image success once and reports the original error with a fallback', () => {
    const images = [{ src: 'good' }, { src: FAILED_IMG }];
    const onLoad = jest.fn();
    const onError = jest.fn();
    Object.defineProperty(MockImage.prototype, 'complete', { configurable: true, value: true });
    try {
      viewerHelper.new({ images, onLoad, onError, defaultImg: { src: 'fallback' } });
      viewerHelper.open();
      expect(onLoad.mock.calls).toEqual([[images[0], 0]]);
      expect(onError).not.toHaveBeenCalled();
      act(() => { $$('li[data-key=next]')[0].click(); });
      viewerHelper.skipAnimation();
      expect(onError.mock.calls).toEqual([[images[1], 1]]);
      expect(onLoad).toHaveBeenCalledTimes(1);
      expect($$('.react-viewer-image')[0].getAttribute('src')).toBe('fallback');
    } finally {
      delete MockImage.prototype['complete'];
    }
  });

  it('does not restart a load when the callback rerenders with equivalent images', () => {
    const onLoad = jest.fn();
    viewerHelper.new({
      images: [{ src: 'good' }], onLoad,
      onChangeImages: () => [{ src: 'good' }],
    });
    viewerHelper.open();
    wrapper.find('#viewer-tester-change-images-btn').simulate('click');
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('ignores obsolete requests after replacing an image, closing and unmounting', () => {
    const pending: any[] = [];
    const onLoad = jest.fn();
    const onError = jest.fn();
    global.Image = class {
      width = 100;
      height = 100;
      set src(value: string) { pending.push(this); }
    };
    try {
      viewerHelper.new({
        images: [{ src: 'slow' }], onLoad, onError,
        onChangeImages: () => [{ src: 'replacement' }],
      });
      viewerHelper.open();
      wrapper.find('#viewer-tester-change-images-btn').simulate('click');
      act(() => pending[0].onload());
      expect(onLoad).not.toHaveBeenCalled();
      act(() => pending[1].onerror());
      expect(onError.mock.calls).toEqual([[{ src: 'replacement' }, 0]]);
      expect($$('.react-viewer-load-error')).toHaveLength(1);
      wrapper.find('.react-viewer-close').simulate('click');
      viewerHelper.open();
      wrapper.find('.react-viewer-close').simulate('click');
      act(() => pending[2].onload());
      viewerHelper.open();
      wrapper.unmount();
      wrapper = null;
      act(() => pending[3].onerror());
      expect(onLoad).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledTimes(1);
    } finally {
      global.Image = MockImage;
    }
  });

  it('shows a load error and recovers when navigating to a valid image', () => {
    viewerHelper.new({ images: [{ src: FAILED_IMG }, { src: img2 }] });
    viewerHelper.open();
    expect($$('.react-viewer-load-error')).toHaveLength(1);
    expect($$('.react-viewer-load-error')[0].getAttribute('role')).toBe('alert');
    expect($$('.react-viewer-load-error')[0].textContent).toBe('Unable to load image.');
    expect($$('img.react-viewer-image')).toHaveLength(0);

    $$('li[data-key=next]')[0].click();
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-load-error')).toHaveLength(0);
    expect($$('img.react-viewer-image')).toHaveLength(1);

    $$('li[data-key=prev]')[0].click();
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-load-error')).toHaveLength(1);
    expect($$('img.react-viewer-image')).toHaveLength(0);
  });

  it('keeps a cached failed image in the error state', () => {
    Object.defineProperty(MockImage.prototype, 'complete', { configurable: true, value: true });
    setGetImageSize(() => 0);
    try {
      viewerHelper.new({ images: [{ src: FAILED_IMG }] });
      viewerHelper.open();
      expect($$('.react-viewer-load-error')).toHaveLength(1);
      expect($$('img.react-viewer-image')).toHaveLength(0);
    } finally {
      delete MockImage.prototype['complete'];
      setGetImageSize(() => 100);
    }
  });

  it('ignores a previous image error after the next image has loaded', () => {
    const pending: any[] = [];
    class DeferredImage {
      width = 100;
      height = 100;
      onload: () => void;
      onerror: () => void;
      set src(value: string) { pending.push(this); }
    }
    global.Image = DeferredImage;
    try {
      viewerHelper.new({ images: [{ src: 'slow-bad' }, { src: 'fast-good' }] });
      viewerHelper.open();
      $$('li[data-key=next]')[0].click();
      viewerHelper.skipAnimation();
      act(() => pending[1].onload());
      expect($$('img.react-viewer-image')).toHaveLength(1);
      act(() => pending[0].onerror());
      expect($$('.react-viewer-load-error')).toHaveLength(0);
      expect($$('img.react-viewer-image')).toHaveLength(1);
    } finally {
      global.Image = MockImage;
    }
  });

  it('set defaultImg', () => {
    const defaultImg = 'deafult_img';

    viewerHelper.new({
      images: [{
        src: FAILED_IMG,
        alt: 'lake',
      }, {
        src: img2,
        alt: 'mountain',
      }],
      defaultImg: {
        src: defaultImg,
        width: 100,
        height: 100,
      },
    });

    viewerHelper.open();

    const imgNode = $$('img.react-viewer-image')[0];
    expect(imgNode.src).toBe(`http://localhost/${defaultImg}`);
    expect(imgNode.style.width).toBe('100px');
    expect(imgNode.style.width).toBe('100px');
  });

  it('set defaultScale', () => {
    viewerHelper.new({
      images: [{
        src: img,
        alt: 'lake',
        defaultSize: {
          width: 100,
          height: 100,
        },
      }, {
        src: img2,
        alt: 'mountain',
      }],
      defaultScale: .5,
    });

    viewerHelper.open();

    const imgNode = $$('img.react-viewer-image')[0];
    expect(imgNode.style.width).toBe('100px');
    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('0.5');
  });

  it('set noLimitInitializationSize', () => {
    viewerHelper.new({
      defaultSize: {
        width: 2000,
        height: 2000,
      },
      images: [{
        src: img,
        alt: 'lake',
        downloadUrl: '',
      }, {
        src: img2,
        alt: 'mountain',
        downloadUrl: '',
      }],
      noLimitInitializationSize: true,
    });
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];
    expect(imgNode.style.width).toBe('2000px');
    expect(imgNode.style.width).toBe('2000px');
  });

  it('set noResetZoomAfterChange', () => {
    viewerHelper.new({
      noResetZoomAfterChange: true,
    });
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    $$('li[data-key=zoomIn]')[0].click();
    viewerHelper.skipAnimation();
    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1.05');

    $$('li[data-key=next]')[0].click();
    viewerHelper.skipAnimation();
    imgNode = $$('img.react-viewer-image')[0];
    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1.05');
  });

  it('handle image change', () => {
    const handleImageChange = jest.fn();
    viewerHelper.new({
      onChange: handleImageChange,
    });
    viewerHelper.open();

    $$('li[data-key=next]')[0].click();

    expect(handleImageChange).toBeCalledWith(expect.objectContaining({
      alt: 'mountain',
      downloadUrl: '',
      src: expect.any(String),
    }), 1);
  });

  it('change image with no loop', () => {
    viewerHelper.new({
      loop: false,
    });
    viewerHelper.open();

    $$('li[data-key=next]')[0].click();
    $$('li[data-key=next]')[0].click();
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('mountain');

    $$('li[data-key=prev]')[0].click();
    $$('li[data-key=prev]')[0].click();
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('lake');

    // next
    triggerKeyboard(document, 'keydown', 39);
    triggerKeyboard(document, 'keydown', 39);
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('mountain');

    // prev
    triggerKeyboard(document, 'keydown', 37);
    triggerKeyboard(document, 'keydown', 37);
    viewerHelper.skipAnimation();
    expect($$('.react-viewer-attribute')[0].innerHTML).toContain('lake');
  });

  it('customized CSS class', () => {
    viewerHelper.new({
      className: 'my-react-viewer',
    });
    viewerHelper.open();

    expect($$('.my-react-viewer')).toHaveLength(1);
  });

  it('showTotal', () => {
    viewerHelper.new({
      className: 'my-react-viewer',
    });
    viewerHelper.open();

    expect($$('.react-viewer-showTotal')[0].innerHTML).toBe('1 of 2');
    triggerKeyboard(document, 'keydown', 39);
    expect($$('.react-viewer-showTotal')[0].innerHTML).toBe('2 of 2');
  });

  it('showTotal', () => {
    viewerHelper.new({
      className: 'my-react-viewer',
      totalName: 'de',
    });
    viewerHelper.open();

    expect($$('.react-viewer-showTotal')[0].innerHTML).toBe('1 de 2');
    triggerKeyboard(document, 'keydown', 39);
    expect($$('.react-viewer-showTotal')[0].innerHTML).toBe('2 de 2');
  });

  it('max scale and min scale', () => {
    viewerHelper.new({
      className: 'my-react-viewer',
      maxScale: 1.06,
      minScale: 0.88,
    });
    viewerHelper.open();

    let imgNode = $$('img.react-viewer-image')[0];

    $$('li[data-key=zoomIn]')[0].click();
    $$('li[data-key=zoomIn]')[0].click();
    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('1.06');
    $$('li[data-key=reset]')[0].click();
    $$('li[data-key=zoomOut]')[0].click();
    $$('li[data-key=zoomOut]')[0].click();
    $$('li[data-key=zoomOut]')[0].click();
    expect(getTransformValue(imgNode.style.transform).scaleX).toBe('0.88');
  });

  it('keeps image position when zooming out at min scale', () => {
    viewerHelper.new({
      minScale: 0.95,
    });
    viewerHelper.open();

    const imgNode = $$('img.react-viewer-image')[0];
    const viewer = $$('.react-viewer')[0];

    triggerWheel(viewer, 'wheel', 1, 10, 20);
    viewerHelper.skipAnimation();
    const transformAtMinScale = getTransformValue(imgNode.style.transform);

    triggerWheel(viewer, 'wheel', 1, 10, 20);
    viewerHelper.skipAnimation();
    const transformAfterExtraZoomOut = getTransformValue(imgNode.style.transform);

    expect(transformAtMinScale.scaleX).toBe('0.95');
    expect(transformAfterExtraZoomOut.translateX).toBe(transformAtMinScale.translateX);
    expect(transformAfterExtraZoomOut.translateY).toBe(transformAtMinScale.translateY);
  });

  it('reset img when change images', () => {
    viewerHelper.new({
      images: [{
        src: img,
        alt: 'lake',
      }],
      onChangeImages: () => {
        return [{
          src: img2,
          alt: 'mountain',
        }];
      },
    });

    viewerHelper.open();
    expect($$('.react-viewer-img-details')[0].innerHTML).toBe('(100 x 100)');
    setGetImageSize(() => 200);
    wrapper.find('#viewer-tester-change-images-btn').simulate('click');
    expect($$('.react-viewer-img-details')[0].innerHTML).toBe('(200 x 200)');
  });
});
