import * as React from 'react';
import Loading from './Loading';
import classnames from 'classnames';

export interface ViewerCanvasProps {
  prefixCls: string;
  imgSrc: string;
  visible: boolean;
  width: number;
  height: number;
  top: number;
  left: number;
  rotate: number;
  onChangeImgState: (width: number, height: number, top: number, left: number) => void;
  onResize: () => void;
  zIndex: number;
  scaleX: number;
  scaleY: number;
  loading: boolean;
  loadFailed?: boolean;
  drag: boolean;
  noTransition?: boolean;
  container: HTMLElement;
  onCanvasMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  onImagesMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export interface ViewerCanvasState {
  isMouseDown?: boolean;
  mouseX?: number;
  mouseY?: number;
}

export default function ViewerCanvas(props: ViewerCanvasProps) {
  const isMouseDown = React.useRef(false);
  const isMouseMove = React.useRef(false);
  const prePosition = React.useRef({
    x: 0,
    y: 0,
  });
  const [ position, setPosition ] = React.useState({
    x: 0,
    y: 0,
  });

  React.useEffect(() => {
    return () => {
      bindEvent(true);
      bindWindowResizeEvent(true);
    };
  }, []);

  React.useEffect(() => {
    bindWindowResizeEvent();

    return () => {
      bindWindowResizeEvent(true);
    };
  });

  React.useEffect(() => {
    if (props.visible && props.drag) {
      bindEvent();
    }
    if (!props.visible && props.drag) {
      handleMouseUp({});
    }
    return () => {
      bindEvent(true);
    };
  }, [props.drag, props.visible]);

  React.useEffect(() => {
    let diffX = position.x - prePosition.current.x;
    let diffY = position.y - prePosition.current.y;
    prePosition.current = {
      x: position.x,
      y: position.y,
    };
    props.onChangeImgState(props.width, props.height, props.top + diffY, props.left + diffX);
  }, [position]);

  function handleResize(e) {
    props.onResize();
  }

  function handleCanvasMouseDown(e) {
    props.onCanvasMouseDown(e);
    handleMouseDown(e);
  }

  function handleMouseDown(e) {
    if (e.button !== 0) {
      return;
    }
    if (!props.visible || !props.drag) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    isMouseDown.current = true;
    prePosition.current = {
      x: e.nativeEvent.clientX,
      y: e.nativeEvent.clientY,
    };
  }

  const handleMouseMove = (e) => {
    if (isMouseDown.current) {
      setPosition({
        x: e.clientX,
        y: e.clientY,
      });
      isMouseMove.current = true
    }
  };

  function handleMouseUp(e) {
    isMouseDown.current = false;
    if(!isMouseMove.current && props.onImagesMouseDown) {
      props.onImagesMouseDown()
    }
    isMouseMove.current = false
  }

  function bindWindowResizeEvent(remove?: boolean) {
    const ownerWindow = props.container && props.container.ownerDocument.defaultView
      ? props.container.ownerDocument.defaultView
      : window;
    if (remove) {
      ownerWindow.removeEventListener('resize', handleResize, false);
    } else {
      ownerWindow.addEventListener('resize', handleResize, false);
    }
  }

  function bindEvent(remove?: boolean) {
    const ownerDocument = props.container ? props.container.ownerDocument : document;
    if (remove) {
      ownerDocument.removeEventListener('click', handleMouseUp, false);
      ownerDocument.removeEventListener('mousemove', handleMouseMove, false);
    } else {
      ownerDocument.addEventListener('click', handleMouseUp, false);
      ownerDocument.addEventListener('mousemove', handleMouseMove, false);
    }
  }

  let imgStyle: React.CSSProperties = {
    width: `${props.width}px`,
    height: `${props.height}px`,
    transform: `
translateX(${props.left !== null ? props.left + 'px' : 'aoto'}) translateY(${props.top}px)
    rotate(${props.rotate}deg) scaleX(${props.scaleX}) scaleY(${props.scaleY})`,
  };

  const imgClass = classnames(`${props.prefixCls}-image`, {
    drag: props.drag,
    [`${props.prefixCls}-image-transition`]: !props.noTransition && !isMouseDown.current,
  });

  let style = {
    zIndex: props.zIndex,
  };

  let imgNode = null;
  if (props.imgSrc !== '') {
    imgNode = <img
    className={imgClass}
    src={props.imgSrc}
    style={imgStyle}
    onMouseDown={handleMouseDown}
    />;
  }
  if (props.loadFailed && props.visible) {
    imgNode = (
      <div
        className={`${props.prefixCls}-load-error`}
        role="alert"
        style={{ display: 'flex', height: '100%', justifyContent: 'center', alignItems: 'center', color: '#fff' }}
      >
        Unable to load image.
      </div>
    );
  }
  if (props.loading) {
    imgNode = (
      <div
        style={{
          display: 'flex',
          height: props.container ? '100%' : `${window.innerHeight - 84}px`,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Loading/>
      </div>
    );
  }

  return (
    <div
    className={`${props.prefixCls}-canvas`}
    onMouseDown={handleCanvasMouseDown}
    style={style}
    >
      {imgNode}
    </div>
  );
}
