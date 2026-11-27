import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSetAtom } from 'jotai';
import { ComposeIcon, DotsIcon, SearchLargeIcon, ChatIcon, GroupIcon } from '../../../svg';
import { useCurrentUser, useLogout } from '../../../adapters/hooks';
import { getHomeCreatePath } from '../../../../pages/pathUtils';
import { Settings } from '../../../../features/settings';
import { Modal500 } from '../../../../components/Modal500';
import { searchModalAtom } from '../../../../state/searchModal';
import { useTranslation } from '../../../i18n/useTranslation';

// ASPHALON: New chat dropdown menu
function NewChatMenu({
  setShowMenu,
  onNewChat,
  onNewGroup,
}: {
  setShowMenu: (v: boolean) => void;
  onNewChat: () => void;
  onNewGroup: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="absolute right-0 top-12 z-50 w-52 dark:bg-dark_bg_2 bg-white rounded-xl shadow-dropdown dark:shadow-dropdown shadow-dropdown-light py-1.5 animate-dropdownIn origin-top-right border dark:border-white/5 border-black/5 backdrop-blur-sm">
      <button
        className="w-full text-left px-5 py-2.5 text-sm dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 flex items-center gap-3 transition-colors duration-150 rounded-lg mx-auto"
        onClick={() => {
          setShowMenu(false);
          onNewChat();
        }}
      >
        <ChatIcon className="dark:fill-dark_svg_1 fill-gray-500 w-5 h-5" />
        {t('sidebar.newChat')}
      </button>
      <button
        className="w-full text-left px-5 py-2.5 text-sm dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 flex items-center gap-3 transition-colors duration-150 rounded-lg mx-auto"
        onClick={() => {
          setShowMenu(false);
          onNewGroup();
        }}
      >
        <GroupIcon className="dark:fill-dark_svg_1 fill-gray-500 w-5 h-5" />
        {t('sidebar.newGroup')}
      </button>
    </div>
  );
}

function SettingsMenu({
  setShowMenu,
  onSettings,
  onLogout,
}: {
  setShowMenu: (v: boolean) => void;
  onSettings: () => void;
  onLogout: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="absolute right-0 top-12 z-50 w-52 dark:bg-dark_bg_2 bg-white rounded-xl shadow-dropdown dark:shadow-dropdown shadow-dropdown-light py-1.5 animate-dropdownIn origin-top-right border dark:border-white/5 border-black/5 backdrop-blur-sm">
      <button
        className="w-full text-left px-5 py-2.5 text-sm dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 transition-colors duration-150"
        onClick={() => {
          setShowMenu(false);
          onSettings();
        }}
      >
        {t('sidebar.settings')}
      </button>
      <button
        className="w-full text-left px-5 py-2.5 text-sm dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 transition-colors duration-150"
        onClick={() => {
          setShowMenu(false);
          onLogout();
        }}
      >
        {t('sidebar.logOut')}
      </button>
    </div>
  );
}

export default function SidebarHeader() {
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const logout = useLogout();
  const setSearchOpen = useSetAtom(searchModalAtom);
  const { t } = useTranslation();
  const [showNewChatMenu, setShowNewChatMenu] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const newChatMenuRef = useRef<HTMLLIElement>(null);
  const settingsMenuRef = useRef<HTMLLIElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (newChatMenuRef.current && !newChatMenuRef.current.contains(event.target as Node)) {
        setShowNewChatMenu(false);
      }
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
        setShowSettingsMenu(false);
      }
    };
    if (showNewChatMenu || showSettingsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNewChatMenu, showSettingsMenu]);

  const handleNewChat = useCallback(() => {
    navigate('/home/create-chat/');
  }, [navigate]);

  const handleNewGroup = useCallback(() => {
    navigate(getHomeCreatePath());
  }, [navigate]);

  const handleOpenSearch = useCallback(() => {
    setSearchOpen(true);
  }, [setSearchOpen]);

  return (
    <>
      <div className="h-[56px] min-h-[56px] dark:bg-dark_bg_2 bg-white flex items-center px-4 flex-shrink-0">
        <div className="w-full flex items-center justify-between">
          {/* Left side: User avatar and search */}
          <div className="flex items-center gap-x-2">
            <button className="btn" title={t('sidebar.profileSettings')} onClick={() => setSettingsOpen(true)}>
              {currentUser.picture ? (
                <img
                  src={currentUser.picture}
                  alt={currentUser.name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-gradient-to-br from-green_1 to-green_2 flex items-center justify-center text-white text-sm font-semibold">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
              )}
            </button>
            <button className="btn" title={t('sidebar.searchChats')} onClick={handleOpenSearch}>
              <SearchLargeIcon className="dark:fill-dark_svg_1 fill-gray-500" />
            </button>
          </div>
          {/* Right side: Action icons */}
          <ul className="flex items-center gap-x-1 relative">
            {/* ASPHALON: Plus button with dropdown for New chat / New group */}
            <li
              className="relative"
              ref={newChatMenuRef}
            >
              <button
                className={`btn ${showNewChatMenu ? 'dark:bg-white/10 bg-black/5' : ''}`}
                title={t('sidebar.newChat')}
                onClick={() => {
                  setShowNewChatMenu((prev) => !prev);
                  setShowSettingsMenu(false);
                }}
              >
                <ComposeIcon className="dark:fill-dark_svg_1 fill-gray-500" />
              </button>
              {showNewChatMenu && (
                <NewChatMenu
                  setShowMenu={setShowNewChatMenu}
                  onNewChat={handleNewChat}
                  onNewGroup={handleNewGroup}
                />
              )}
            </li>
            <li
              className="relative"
              ref={settingsMenuRef}
            >
              <button
                className={`btn ${showSettingsMenu ? 'dark:bg-white/10 bg-black/5' : ''}`}
                title={t('sidebar.menu')}
                onClick={() => {
                  setShowSettingsMenu((prev) => !prev);
                  setShowNewChatMenu(false);
                }}
              >
                <DotsIcon className="dark:fill-dark_svg_1 fill-gray-500" />
              </button>
              {showSettingsMenu && (
                <SettingsMenu
                  setShowMenu={setShowSettingsMenu}
                  onSettings={() => setSettingsOpen(true)}
                  onLogout={logout}
                />
              )}
            </li>
          </ul>
        </div>
      </div>
      {settingsOpen && (
        <Modal500 requestClose={() => setSettingsOpen(false)}>
          <Settings requestClose={() => setSettingsOpen(false)} />
        </Modal500>
      )}
    </>
  );
}
