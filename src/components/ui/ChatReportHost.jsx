import { useSyncExternalStore } from 'react';
import ChatReport from '../canvas/rooms/Chat/ChatReport';
import {
    closeChatReport,
    getChatReportServerSnapshot,
    getChatReportSnapshot,
    subscribeChatReport,
} from '../../utils/chatReportStore.js';

/**
 * ChatReportHost — 聊天报告的 DOM 宿主
 * 必须渲染在 Canvas 之外（App 层）。3D 房间和宿主订阅同一个轻量状态源，
 * 因此打开报告的同一时刻就会锁定 Canvas 交互，不会发生滚动穿透。
 */
const ChatReportHost = () => {
    const report = useSyncExternalStore(
        subscribeChatReport,
        getChatReportSnapshot,
        getChatReportServerSnapshot,
    );

    if (!report.open) return null;

    return (
        <ChatReport
            selectedMonth={report.month}
            onClose={() => closeChatReport()}
        />
    );
};

export default ChatReportHost;
