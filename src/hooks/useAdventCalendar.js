import { useState } from "react";
import {
  getTodayVN,
  loadOpenedDays,
  saveOpenedDays,
  getTileStatus,
  isPuzzleCorrect,
} from "../utils/adventStorage";

export function useAdventCalendar(tiles = []) {
  const [openedDays, setOpenedDays] = useState(() => loadOpenedDays());
  const [activeTile, setActiveTile] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const todayVN = getTodayVN();

  function markDayAsOpened(dayNum) {
    const id = Number(dayNum);
    setOpenedDays((prev) => {
      if (prev.includes(id)) return prev;
      return saveOpenedDays([...prev, id]);
    });
  }

  function handleTileClick(tile) {
    const dayNum = Number(tile.day);
    const status = getTileStatus(tile, openedDays, todayVN);

    if (status === "locked") {
      setStatusMessage(`Chưa tới ngày mở ô Day ${dayNum} (${tile.date}) nha!`);
      return;
    }

    setStatusMessage("");
    setActiveTile({
      ...tile,
      day: dayNum,
      status,
      hasPuzzle: Boolean(tile.puzzle_question && String(tile.puzzle_question).trim()),
    });

    if (status === "available" && !tile.puzzle_question) {
      markDayAsOpened(dayNum);
    }
  }

  function handleSubmitPuzzle(answerInput) {
    if (!activeTile) return false;
    const passed = isPuzzleCorrect(answerInput, activeTile.puzzle_answer);
    if (passed) {
      markDayAsOpened(activeTile.day);
      setActiveTile((prev) => (prev ? { ...prev, status: "opened", puzzleSolved: true } : null));
      setStatusMessage("");
    } else {
      setStatusMessage("Chưa đúng rồi, thử lại nhé!");
    }
    return passed;
  }

  return {
    tiles,
    todayVN,
    openedDays,
    activeTile,
    setActiveTile,
    statusMessage,
    handleTileClick,
    handleSubmitPuzzle,
  };
}