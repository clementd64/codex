import { useEffect, useMemo, useRef, useState } from "preact/hooks";

interface Props {
  required?: boolean;
  completion(input: string): string[];
  onSelect(item: string): void;
}

export function Select({ required, completion, onSelect }: Props) {
  const [focus, setFocus] = useState(false);
  const [input, setInput] = useState("");

  const blurTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(blurTimeout.current), []);

  const selection = useMemo(() => completion(input), [input]);

  return (
    <div class={`dropdown w-full ${focus ? "dropdown-open" : ""}`}>
      <input
        type="text"
        value={input}
        class="input input-bordered bg-base-100 w-full"
        required={required}
        onFocus={() => {
          clearTimeout(blurTimeout.current);
          setFocus(true);
        }}
        onBlur={() => {
          clearTimeout(blurTimeout.current);
          blurTimeout.current = setTimeout(() => setFocus(false), 50);
        }}
        onInput={(e) => setInput((e.target as HTMLInputElement).value)}
      />
      {selection.length > 0 ? (
        <ul class="dropdown-content menu flex-nowrap bg-base-200 rounded-box w-full p-2 shadow-sm max-h-[50dvh] overflow-y-auto">
          {selection.map((v) => (
            <li key={v}>
              <span onClick={() => onSelect(v)}>{v}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
