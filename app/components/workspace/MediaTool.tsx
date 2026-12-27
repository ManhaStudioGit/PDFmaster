import { Info, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import FileNameField from "../ui/FileNameField";
import Notice from "../ui/Notice";
import ToolIcon from "../ui/ToolIcon";
import FinishedView from "./FinishedView";
import PartFields from "./PartFields";
import Timeline, { type Part } from "./Timeline";
import ToolStart, { type ToolStartProps } from "./ToolStart";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "./Workspace";
import { FILE_KINDS } from "../../lib/fileKinds";
import { readMedia, type MediaInfo } from "../../lib/media/engine";
import { clock } from "../../lib/media/formats.ts";
import { useMediaSave } from "../../lib/media/useMediaSave";
import { formatSize, safeFileName } from "../../lib/pageOrder";
import { ReadableError } from "../../lib/pdfErrors";
import { useOneFile } from "../../lib/useOneFile";

export type OpenMedia = MediaInfo & { file: File; /** The part between the handles. All of it without a timeline. */ part: Part; /** Where the player is, in seconds. */ time: number };

export type MediaToolProps = Pick<ToolStartProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  settings?: (media: OpenMedia) => React.ReactNode;
  make: (media: OpenMedia, onProgress: (share: number) => void, signal: AbortSignal) => Promise<Blob>;
  /** Added to the name. */
  suffix?: string;
  ending: (media: OpenMedia) => string;
  /** What is made, such as "video". */
  kind: string;
  /** Left of the button: what the new file will be. */
  summary?: (media: OpenMedia) => string;
  contents: (media: OpenMedia) => string;
  /** Shows handles to choose a part. The number is the length in seconds that is chosen at the start. */
  timeline?: boolean | number;
  /** Needed for the work, because the tool can do nothing without it. */
  needs?: "sound";
  /** Changes how the player looks, such as turned. */
  playerStyle?: React.CSSProperties;
  /** Something to know about the finished file. */
  note?: React.ReactNode;
};

const VIDEO_KINDS = "MP4, MOV, WebM or MKV.";
const SOUND_KINDS = "MP3, WAV, AAC, FLAC or OGG.";

/** A whole tool that makes something from one video or recording. */
export default function MediaTool({
  tool, intro, steps, questions, next, settings, make, suffix = "", ending, kind, summary, contents, timeline = false, needs, playerStyle, note,
}: MediaToolProps) {
  const [part, setPart] = useState<Part>({ start: 0, end: 0 });
  const [time, setTime] = useState(0);
  const [cantPlay, setCantPlay] = useState(false);
  const isVideoTool = tool.opens === "videos";
  const opened = useOneFile<{ info: MediaInfo; url: string }>({
    wrongKind: isVideoTool ? `isn't a video that works here. Use ${VIDEO_KINDS.slice(0, -1)}` : `isn't a recording that works here. Use ${SOUND_KINDS.slice(0, -1)}`,
    failed: "This file couldn't be opened. It may be damaged.",
    read: async (file) => {
      const info = await readMedia(file);
      if (isVideoTool && !info.video) throw new ReadableError("There are no moving pictures in this file. Use one of the audio tools for it.");
      if (needs === "sound" && !info.sound) throw new ReadableError("This video has no sound.");
      setPart({ start: 0, end: typeof timeline === "number" ? Math.min(timeline, info.duration) : info.duration });
      setTime(0);
      setCantPlay(false);
      return { info, url: URL.createObjectURL(file) };
    },
  });
  const { file, content, errors, setErrors } = opened;
  const saved = useMediaSave(setErrors);
  const player = useRef<HTMLVideoElement>(null);
  const url = content?.url;
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const close = () => {
    saved.stop();
    saved.clear();
    opened.close();
  };

  if (!file || !content) {
    return (
      <ToolStart
        {...{ tool, intro, steps, questions, next }}
        upload={{
          title: isVideoTool ? "Drop your video here" : "Drop your recording here", description: isVideoTool ? VIDEO_KINDS : SOUND_KINDS,
          accept: FILE_KINDS[tool.opens ?? "videos"], opening: opened.opening, errors, onFiles: opened.open, onCancel: close,
        }}
      />
    );
  }

  const { info } = content;
  const media: OpenMedia = { ...info, file, part, time };
  const end = ending(media);
  const fileName = safeFileName(opened.name + suffix, kind, end);
  if (saved.finished) {
    return (
      <FinishedView
        tool={tool} {...saved.finished} kind={kind} fileName={fileName} contents={contents(media)} pages={[]}
        backLabel={isVideoTool ? "Back to the video" : "Back to the recording"} onBack={saved.clear} onNewFile={close}
      >
        {note}
      </FinishedView>
    );
  }

  const seek = (to: number) => {
    setTime(to);
    if (player.current) player.current.currentTime = to;
  };
  const watch = () => {
    const element = player.current;
    if (!element) return;
    setTime(element.currentTime);
    // Playing stops at the end of the part, so the person hears where it ends.
    if (timeline && !element.paused && element.currentTime >= part.end) {
      element.pause();
      element.currentTime = part.start;
    }
  };
  const Player = info.video ? "video" : "audio";
  return (
    <WorkArea
      tool={tool} saving={saved.saving} settingsBelow
      settings={(
        <>
          {timeline !== false && <PartFields part={part} duration={info.duration} onChange={setPart} />}
          {settings?.(media)}
          <div>
            <PanelTitle>Your new {kind}</PanelTitle>
            <div className="mt-3"><FileNameField value={opened.name} onChange={opened.setName} extension={`${suffix}${end}`} /></div>
            <dl className="mt-3">
              <Fact label="Original">{formatSize(file.size)}</Fact>
              <Fact label="Length">{clock(info.duration)}</Fact>
              {info.video && <Fact label="Size">{info.video.width} × {info.video.height}</Fact>}
              {isVideoTool && <Fact label="Sound">{info.sound ? "Yes" : "None"}</Fact>}
            </dl>
          </div>
          <Tip icon={Info}>Use only {isVideoTool ? "videos" : "recordings"} you own or have permission to use.</Tip>
          <Button onClick={close} className="self-start md:hidden">Use another file</Button>
        </>
      )}
      actions={(
        <ActionBar name={summary?.(media) ?? file.name} detail={saved.saving ? "Keep this page open" : <span className="max-md:hidden">Your original file does not change</span>}>
          {saved.saving
            ? <Button kind="bar-quiet" icon={X} onClick={saved.stop}>Stop</Button>
            : <Button kind="bar-quiet" onClick={close} className={secondAction}>Use another file</Button>}
          <SaveButton
            saving={saved.saving} progress={saved.progress} unit="%"
            onClick={() => {
              player.current?.pause();
              void saved.save((onProgress, signal) => make(media, onProgress, signal));
            }}
          >
            Save {kind}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label={isVideoTool ? "Video" : "Recording"} className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-canvas max-md:flex-none max-md:overflow-visible">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div className="mx-auto flex w-full max-w-[860px] flex-1 flex-col items-center justify-center gap-5 px-4 py-6 lg:px-8">
          {!info.video && <ToolIcon icon={tool.icon} material={tool.material} size={120} />}
          {cantPlay && <p role="status" className="rounded-xl bg-surface px-4 py-3">This browser can&apos;t play this file, but the tool may still be able to change it.</p>}
          <div className={`flex w-full items-center justify-center ${info.video ? "min-h-0 max-md:aspect-square md:h-[calc(100dvh-420px)] md:min-h-64" : ""} ${cantPlay ? "hidden" : ""}`}>
            <Player
              ref={player} src={content.url} controls playsInline preload="metadata" aria-label={isVideoTool ? "Your video" : "Your recording"}
              onTimeUpdate={watch} onSeeked={watch} onError={() => setCantPlay(true)} style={playerStyle}
              className={info.video ? "max-h-full max-w-full rounded-xl bg-black shadow-card transition-transform" : "w-full"}
            />
          </div>
          {timeline !== false && (
            <Timeline
              file={file} duration={info.duration} hasVideo={info.video !== null} hasSound={info.sound !== null} part={part} onChange={setPart} time={time} onSeek={seek}
            />
          )}
        </div>
      </section>
    </WorkArea>
  );
}
