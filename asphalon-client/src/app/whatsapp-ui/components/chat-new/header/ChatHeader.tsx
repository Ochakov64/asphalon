import React, { useCallback, useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSetAtom } from 'jotai';
import {
  CallIcon,
  DotsIcon,
  VideoCallIcon,
} from '../../../svg';
// ASPHALON: Import from shared package
import { ConversationDisplay } from '@asphalon/shared';
import { useTypingNames } from '../../../adapters/hooks';
import { useCallContext } from '../../../providers/CallProvider';
import { useOpenRoomSettings } from '../../../../state/hooks/roomSettings';
import { searchModalAtom } from '../../../../state/searchModal';
import { useMatrixClient } from '../../../../hooks/useMatrixClient';
import { useIgnoredUsers } from '../../../../hooks/useIgnoredUsers';
import { useToast } from '../../Toast';
import { useTranslation } from '../../../i18n/useTranslation';

type ChatHeaderProps = {
  conversation: ConversationDisplay;
};

export default function ChatHeader({ conversation }: ChatHeaderProps) {
  const navigate = useNavigate();
  const mx = useMatrixClient();
  const typingNames = useTypingNames(conversation._id);
  const isTyping = typingNames.length > 0;
  const { placeVoiceCall, placeVideoCall, activeCall } = useCallContext();
  const openRoomSettings = useOpenRoomSettings();
  const setSearchOpen = useSetAtom(searchModalAtom);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const menuRef = useRef<HTMLLIElement>(null);
  const ignoredUsers = useIgnoredUsers();
  const { showError, showSuccess } = useToast();
  const { t } = useTranslation();

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside as EventListener);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside as EventListener);
  }, [menuOpen]);

  const handleVoiceCall = useCallback(() => {
    if (activeCall) {
      console.warn('Already in a call');
      return;
    }
    placeVoiceCall(conversation._id);
  }, [placeVoiceCall, conversation._id, activeCall]);

  const handleVideoCall = useCallback(() => {
    if (activeCall) {
      console.warn('Already in a call');
      return;
    }
    placeVideoCall(conversation._id);
  }, [placeVideoCall, conversation._id, activeCall]);

  const handleOpenChatInfo = useCallback(() => {
    openRoomSettings(conversation._id);
    setMenuOpen(false);
  }, [openRoomSettings, conversation._id]);

  const handleOpenSearch = useCallback(() => {
    setSearchOpen(true);
  }, [setSearchOpen]);

  const handleMenuToggle = useCallback(() => {
    setMenuOpen(prev => !prev);
  }, []);

  // ASPHALON: Leave chat function - leaves, forgets, and purges room from server
  const handleLeaveChat = useCallback(async () => {
    if (isLeaving) return;

    // Confirm before leaving
    const confirmed = window.confirm(t('chat.confirmDelete'));
    if (!confirmed) {
      setMenuOpen(false);
      return;
    }

    setIsLeaving(true);
    const roomId = conversation._id;
    try {
      // Step 1: Leave the room
      await mx.leave(roomId);

      // Step 2: Forget the room (removes it from room list on this client)
      try { await mx.forget(roomId); } catch { /* ignore */ }

      // Step 3: Purge the room from the server via Admin API (only works if user is admin)
      try {
        const accessToken = mx.getAccessToken();
        const baseUrl = mx.baseUrl;
        const purgeResponse = await fetch(
          `${baseUrl}/_synapse/admin/v2/rooms/${encodeURIComponent(roomId)}`,
          {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ purge: true }),
          }
        );
        if (purgeResponse.ok) {
          console.log('[Asphalon] Room purged from server:', roomId);
        } else {
          // Not an admin - room is left/forgotten but not purged (that's fine)
          console.log('[Asphalon] Could not purge room (not admin), left and forgot only');
        }
      } catch (purgeErr) {
        console.warn('[Asphalon] Room purge failed (continuing):', purgeErr);
      }

      navigate('/home');
    } catch (err) {
      console.error('Failed to leave chat:', err);
      showError(t('error.leaveFailed'));
    } finally {
      setIsLeaving(false);
      setMenuOpen(false);
    }
  }, [mx, conversation._id, navigate, isLeaving, showError]);

  // ASPHALON: Archive chat function (low priority tag)
  const handleArchiveChat = useCallback(async () => {
    if (isArchiving) return;

    const confirmed = window.confirm(t('chat.confirmArchive'));
    if (!confirmed) {
      setMenuOpen(false);
      return;
    }

    setIsArchiving(true);
    try {
      await mx.setRoomTag(conversation._id, 'm.lowpriority', { order: 0.5 });
      setMenuOpen(false);
      navigate('/home');
    } catch (err) {
      console.error('Failed to archive chat:', err);
      showError(t('error.archiveFailed'));
    } finally {
      setIsArchiving(false);
    }
  }, [mx, conversation._id, navigate, isArchiving, showError]);

  // ASPHALON: Block user function (only for DMs)
  const handleBlockUser = useCallback(async () => {
    if (isBlocking || conversation.isGroup) return;

    // Get the other user in the DM
    const room = mx.getRoom(conversation._id);
    if (!room) return;

    const myUserId = mx.getUserId();
    const members = room.getMembers().filter(m => m.userId !== myUserId);
    const otherUser = members[0];

    if (!otherUser) {
      showError(t('chat.blockFailed'));
      return;
    }

    const confirmed = window.confirm(`${otherUser.name || otherUser.userId}? ${t('chat.confirmBlock')}`);
    if (!confirmed) {
      setMenuOpen(false);
      return;
    }

    setIsBlocking(true);
    try {
      // Add user to ignored list
      await mx.setIgnoredUsers([...ignoredUsers, otherUser.userId]);
      setMenuOpen(false);
      showSuccess(`${otherUser.name || otherUser.userId} ${t('chat.blocked')}`);
    } catch (err) {
      console.error('Failed to block user:', err);
      showError(t('error.blockFailed'));
    } finally {
      setIsBlocking(false);
    }
  }, [mx, conversation._id, conversation.isGroup, ignoredUsers, isBlocking, showError, showSuccess]);

  return (
    <div className="h-[60px] min-h-[60px] dark:bg-dark_bg_2 bg-white flex items-center px-4 select-none flex-shrink-0 border-b dark:border-b-dark_border_1/30 border-b-gray-100">
      <div className="w-full flex items-center justify-between">
        {/* Left */}
        <div className="flex items-center gap-x-3">
          {/* Back button (mobile) */}
          <button
            className="btn md:hidden"
            onClick={() => navigate('/home')}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              width="24"
              height="24"
              className="dark:fill-dark_svg_1 fill-gray-600"
            >
              <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
            </svg>
          </button>
          {/* Avatar - opens chat info */}
          <button
            className="btn"
            onClick={handleOpenChatInfo}
            title={t('chat.viewInfo')}
          >
            {conversation.picture ? (
              <img
                src={conversation.picture}
                alt=""
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-gradient-to-br from-green_1 to-green_2 flex items-center justify-center text-white text-sm font-semibold">
                {conversation.name.charAt(0).toUpperCase()}
              </div>
            )}
          </button>
          {/* Name and status - opens chat info */}
          <button
            className="flex flex-col items-start text-left"
            onClick={handleOpenChatInfo}
          >
            <h1 className="dark:text-white text-gray-900 text-[15px] font-semibold">
              {conversation.name}
            </h1>
            <span className={`text-xs ${isTyping ? 'text-green_1' : 'dark:text-dark_svg_2 text-gray-500'}`}>
              {isTyping
                ? `${typingNames.join(', ')} ${t('chat.typing')}`
                : conversation.isGroup
                  ? `${conversation.memberCount} ${conversation.memberCount !== 1 ? t('chat.members') : t('chat.member')}`
                  : t('chat.tapForInfo')}
            </span>
          </button>
        </div>
        {/* Right */}
        <ul className="flex items-center gap-x-1">
          <li>
            <button
              className="btn"
              onClick={handleVideoCall}
              title={t('chat.videoCall')}
            >
              <VideoCallIcon className="fill-green_1" />
            </button>
          </li>
          <li>
            <button
              className="btn"
              onClick={handleVoiceCall}
              title={t('chat.voiceCall')}
            >
              <CallIcon />
            </button>
          </li>
          <li className="relative" ref={menuRef}>
            <button
              className="btn"
              onClick={handleMenuToggle}
              title={t('chat.moreOptions')}
            >
              <DotsIcon className="dark:fill-dark_svg_1 fill-gray-500" />
            </button>
            {/* Dropdown menu */}
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-52 dark:bg-dark_bg_2 bg-white rounded-xl shadow-dropdown dark:shadow-dropdown shadow-dropdown-light z-50 py-1.5 border dark:border-white/5 border-black/5 animate-dropdownIn origin-top-right backdrop-blur-sm">
                <button
                  className="w-full px-4 py-2.5 text-left dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 text-sm transition-colors duration-150"
                  onClick={handleOpenChatInfo}
                >
                  {t('chat.info')}
                </button>
                <button
                  className="w-full px-4 py-2.5 text-left dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 text-sm transition-colors duration-150"
                  onClick={handleOpenSearch}
                >
                  {t('chat.searchInChat')}
                </button>
                <button
                  className="w-full px-4 py-2.5 text-left dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 text-sm disabled:opacity-40 transition-colors duration-150"
                  onClick={handleArchiveChat}
                  disabled={isArchiving}
                >
                  {isArchiving ? t('chat.archiving') : t('chat.archiveChat')}
                </button>
                {/* ASPHALON: Block option only for DMs */}
                {!conversation.isGroup && (
                  <button
                    className="w-full px-4 py-2.5 text-left dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 text-sm disabled:opacity-40 transition-colors duration-150"
                    onClick={handleBlockUser}
                    disabled={isBlocking}
                  >
                    {isBlocking ? t('chat.blocking') : t('chat.blockUser')}
                  </button>
                )}
                <div className="border-t dark:border-dark_border_1/50 border-gray-100 my-1 mx-3" />
                <button
                  className="w-full px-4 py-2.5 text-left text-red-400 hover:dark:bg-dark_hover_1 hover:bg-red-50 text-sm disabled:opacity-40 transition-colors duration-150"
                  onClick={handleLeaveChat}
                  disabled={isLeaving}
                >
                  {isLeaving ? t('chat.leaving') : t('chat.leaveChat')}
                </button>
              </div>
            )}
          </li>
        </ul>
      </div>
    </div>
  );
}
