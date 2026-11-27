import React, { useState } from 'react';
import { ReturnIcon, SearchIcon } from '../../../svg';
import { useTranslation } from '../../../i18n/useTranslation';

type SearchProps = {
  searchLength: number;
  onSearch: (query: string) => void;
  onClear: () => void;
};

export default function Search({ searchLength, onSearch, onClear }: SearchProps) {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.currentTarget.value) {
      onSearch(e.currentTarget.value);
    } else if (!e.currentTarget.value) {
      onClear();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) {
      onClear();
    } else {
      onSearch(e.target.value);
    }
  };

  return (
    <div className="h-[49px] min-h-[49px] py-1.5 flex-shrink-0">
      <div className="px-3">
        <div className="flex items-center gap-x-2">
          <div className={`w-full flex dark:bg-dark_bg_2 bg-gray-100 rounded-xl pl-2 transition-all duration-200 ${show ? 'ring-2 ring-green_1/30' : ''}`}>
            {show || searchLength > 0 ? (
              <span
                className="w-8 flex items-center justify-center rotateAnimation cursor-pointer"
                onClick={onClear}
              >
                <ReturnIcon className="fill-green_1 w-5" />
              </span>
            ) : (
              <span className="w-8 flex items-center justify-center">
                <SearchIcon className="dark:fill-dark_svg_2 fill-gray-400 w-5" />
              </span>
            )}
            <input
              type="text"
              placeholder={t('search.placeholder')}
              className="input !bg-transparent !ring-0"
              onFocus={() => setShow(true)}
              onBlur={() => searchLength === 0 && setShow(false)}
              onKeyDown={handleKeyDown}
              onChange={handleChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
