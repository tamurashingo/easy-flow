"use client";

import { useState } from "react";
import { WorkflowConfig, ScreenDefinition } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { ScreenEditor } from "./screen-editor";

interface ScreenListEditorProps {
  config: WorkflowConfig;
  onChange: (config: WorkflowConfig) => void;
}

export function ScreenListEditor({ config, onChange }: ScreenListEditorProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(
    config.screens.length > 0 ? 0 : -1
  );

  const addScreen = () => {
    const newScreen: ScreenDefinition = {
      id: `scr_${Date.now()}`,
      name: "新しい画面",
      fields: [],
    };
    const screens = [...config.screens, newScreen];
    onChange({ ...config, screens });
    setSelectedIndex(screens.length - 1);
  };

  const removeScreen = (index: number) => {
    const removedId = config.screens[index].id;
    const screens = config.screens.filter((_, i) => i !== index);
    const end_screens = config.end_screens.filter((s) => s !== removedId);
    const steps = config.steps.filter(
      (s) => s.from !== removedId && s.to !== removedId
    );
    onChange({ ...config, screens, end_screens, steps });
    setSelectedIndex(Math.min(selectedIndex, screens.length - 1));
  };

  const moveScreen = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= config.screens.length) return;
    const screens = [...config.screens];
    [screens[index], screens[newIndex]] = [screens[newIndex], screens[index]];
    onChange({ ...config, screens });
    setSelectedIndex(newIndex);
  };

  const updateScreen = (screen: ScreenDefinition) => {
    const oldId = config.screens[selectedIndex].id;
    const screens = config.screens.map((s, i) =>
      i === selectedIndex ? screen : s
    );

    let { end_screens, steps } = config;
    if (oldId !== screen.id) {
      end_screens = end_screens.map((s) => (s === oldId ? screen.id : s));
      steps = steps.map((s) => ({
        ...s,
        from: s.from === oldId ? screen.id : s.from,
        to: s.to === oldId ? screen.id : s.to,
      }));
    }

    onChange({ ...config, screens, end_screens, steps });
  };

  return (
    <div className="flex gap-4 h-[600px]">
      <div className="w-64 border rounded-md flex flex-col">
        <div className="p-2 border-b flex items-center justify-between">
          <span className="text-sm font-medium">画面一覧</span>
          <Button type="button" variant="ghost" size="sm" onClick={addScreen}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-1">
            {config.screens.map((screen, i) => (
              <div
                key={i}
                className={`flex items-center gap-1 px-2 py-1.5 rounded cursor-pointer text-sm group ${
                  i === selectedIndex
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted"
                }`}
                onClick={() => setSelectedIndex(i)}
              >
                <span className="flex-1 truncate">
                  {screen.name || screen.id}
                </span>
                <div className="hidden group-hover:flex items-center gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveScreen(i, -1);
                    }}
                    disabled={i === 0}
                  >
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveScreen(i, 1);
                    }}
                    disabled={i === config.screens.length - 1}
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeScreen(i);
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="flex-1 border rounded-md p-4 overflow-y-auto">
        {selectedIndex >= 0 && selectedIndex < config.screens.length ? (
          <ScreenEditor
            screen={config.screens[selectedIndex]}
            screens={config.screens}
            onChange={updateScreen}
          />
        ) : (
          <p className="text-muted-foreground text-sm">
            画面を選択するか、新しい画面を追加してください
          </p>
        )}
      </div>
    </div>
  );
}
