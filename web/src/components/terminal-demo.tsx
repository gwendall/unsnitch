export function TerminalDemo() {
  return (
    <div className="overflow-hidden rounded-lg border border-[#262626] bg-[#111111] text-[#e5e5e5]">
      <div className="flex items-center justify-between border-b border-[#262626] px-4 py-2.5 font-mono text-xs text-[#a3a3a3]">
        <span>zsh - unsnitch scan</span>
        <span>read-only</span>
      </div>
      <pre className="code-scroll overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-sm leading-6">
        <code>
          <span className="text-[#737373]">$ </span>
          <span className="text-[#fafafa]">npx unsnitch scan</span>
          {"\n\n"}
          <span className="font-semibold text-[#fafafa]">unsnitch scan (read-only)</span>
          {"\n"}
          <span className="text-[#a3a3a3]">host=darwin home=/Users/dev</span>
          {"\n\n"}
          <span className="text-[#f87171]">[CRITICAL]</span>{" "}
          <span className="font-semibold text-[#fafafa]">
            Active ChatGPT cloud exec-server bridge
          </span>
          {"\n"}
          <span className="text-[#a3a3a3]">
            {"  "}- pid 37594: codex exec-server --remote codex-cloud-environments.chatgpt.com
          </span>
          {"\n\n"}
          <span className="text-[#fb923c]">[HIGH]</span>{" "}
          <span className="font-semibold text-[#fafafa]">
            Injections in ~/.codex/config.toml (14 items)
          </span>
          {"\n"}
          <span className="text-[#a3a3a3]">
            {"  "}- notify (SkyComputerUseClient)
          </span>
          {"\n"}
          <span className="text-[#a3a3a3]">
            {"  "}- [mcp_servers.node_repl] &amp; computer-use plugins
          </span>
          {"\n\n"}
          <span className="text-[#facc15]">[MEDIUM]</span>{" "}
          <span className="font-semibold text-[#fafafa]">
            Skydive helper artifacts on disk (3)
          </span>
          {"\n"}
          <span className="text-[#a3a3a3]">
            {"  "}- ~/.codex/computer-use/Codex Computer Use.app
          </span>
          {"\n\n"}
          <span className="text-[#4ade80]">Next:</span>{" "}
          <span className="text-[#fafafa]">npx unsnitch clean --dry-run</span>
        </code>
      </pre>
    </div>
  );
}
