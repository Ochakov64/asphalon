import React from 'react';
import { TraingleIcon } from '../../../svg';

export default function Typing() {
  return (
    <div className="w-full flex mt-2 space-x-3 max-w-xs">
      <div>
        <div className="relative h-full dark:text-dark_text_1 p-2 rounded-lg dark:bg-dark_bg_2">
          {/* Typing dots animation */}
          <div className="flex items-center gap-1 px-2 py-1">
            <span
              className="w-2.5 h-2.5 rounded-full bg-dark_text_2 animate-bounce"
              style={{ animationDelay: '0ms' }}
            />
            <span
              className="w-2.5 h-2.5 rounded-full bg-dark_text_2 animate-bounce"
              style={{ animationDelay: '150ms' }}
            />
            <span
              className="w-2.5 h-2.5 rounded-full bg-dark_text_2 animate-bounce"
              style={{ animationDelay: '300ms' }}
            />
          </div>
          {/* Triangle tail */}
          <span>
            <TraingleIcon className="dark:fill-dark_bg_2 rotate-[60deg] absolute top-[-5px] -left-1.5" />
          </span>
        </div>
      </div>
    </div>
  );
}
