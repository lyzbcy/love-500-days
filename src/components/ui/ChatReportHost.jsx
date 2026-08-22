import { useState, useEffect } from 'react';
import ChatReport from '../canvas/rooms/Chat/ChatReport';

/**
 * ChatReportHost — 聊天报告的 DOM 宿主
 * 必须渲染在 Canvas 之外（App 层）。3D 房间通过 'open-chat-report' 事件请求打开，
 * 关闭时广播 'close-chat-report' 让 3D 房间恢复交互。
 */
const ChatReportHost = () => {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const onOpen = () => setOpen(true);
        const onCloseQuiet = () => setOpen(false);
        window.addEventListener('open-chat-report', onOpen);
        window.addEventListener('close-chat-report-quiet', onCloseQuiet);
        return () => {
            window.removeEventListener('open-chat-report', onOpen);
            window.removeEventListener('close-chat-report-quiet', onCloseQuiet);
        };
    }, []);

    if (!open) return null;

    return (
        <ChatReport
            onClose={() => {
                setOpen(false);
                window.dispatchEvent(new CustomEvent('close-chat-report'));
            }}
        />
    );
};

export default ChatReportHost;
