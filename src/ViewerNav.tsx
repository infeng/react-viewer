import * as React from 'react';
import classnames from 'classnames';
import { ImageDecorator } from './ViewerProps';

export interface ViewerNavProps {
  prefixCls: string;
  images: ImageDecorator[];
  activeIndex: number;
  noTransition?: boolean;
  onChangeImg: (index: number) => void;
}

export default function ViewerNav(props: ViewerNavProps) {
  const { activeIndex = 0 } = props;

  function handleChangeImg(newIndex) {
    if (activeIndex === newIndex) {
      return;
    }
    props.onChangeImg(newIndex);
  }

  let marginLeft = `calc(50% - ${activeIndex + 1} * 31px)`;
  let listStyle = {
    marginLeft: marginLeft,
  };

  const listClass = classnames(`${props.prefixCls}-list`, {
    [`${props.prefixCls}-list-transition`]: !props.noTransition,
  });

  return (
    <div className={`${props.prefixCls}-navbar`}>
      <ul className={listClass} style={listStyle}>
        {props.images.map((item, index) =>
          <li
          key={index}
          className={index === activeIndex ? 'active' : ''}
          onClick={() => { handleChangeImg(index); }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ' || event.keyCode === 13 || event.keyCode === 32) {
              event.preventDefault();
              event.stopPropagation();
              handleChangeImg(index);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={item.alt ? `View ${item.alt}` : `View image ${index + 1}`}
          >
            <img src={item.src} alt={item.alt} />
          </li>,
          )
        }
      </ul>
    </div>
  );
}
