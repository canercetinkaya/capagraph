import { useId, useState, type FocusEvent, type KeyboardEvent } from "react";

/** Horizontal tabs with roving focus and activation by click, Enter, or Space. */
export function useTabs<T extends string>(selected: T, onSelect: (tab: T) => void) {
  const id = useId();
  const [focused, setFocused] = useState<T | null>(null);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    );
    const index = tabs.findIndex((tab) => tab === event.target);
    if (index === -1) return;

    let next: number;
    switch (event.key) {
      case "ArrowLeft":
        next = (index + tabs.length - 1) % tabs.length;
        break;
      case "ArrowRight":
        next = (index + 1) % tabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    tabs[next]?.focus();
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
  }

  function tabProps(tab: T) {
    return {
      id: id + "-tab-" + tab,
      role: "tab",
      "aria-controls": id + "-panel-" + tab,
      "aria-selected": selected === tab,
      tabIndex: (focused ?? selected) === tab ? 0 : -1,
      onFocus: () => setFocused(tab),
      onClick: () => onSelect(tab),
    };
  }

  function panelProps(tab: T) {
    return {
      id: id + "-panel-" + tab,
      role: "tabpanel",
      "aria-labelledby": id + "-tab-" + tab,
      hidden: selected !== tab,
      tabIndex: 0,
    };
  }

  return { tabListProps: { onKeyDown, onBlur }, tabProps, panelProps };
}
