import { ArrowDown, ArrowUp, Check, Info, LoaderCircle, Pause, Play, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import Button from "../ui/Button";
import { Choices, NumberField, Switch } from "../ui/Controls";
import FileNameField from "../ui/FileNameField";
import Notice from "../ui/Notice";
import ToolIcon from "../ui/ToolIcon";
import FinishedView from "./FinishedView";
import ToolStart, { type ToolStartProps } from "./ToolStart";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "./Workspace";
import { FILE_KINDS } from "../../lib/fileKinds";
import { convertMedia, gainFor, listen, type SoundOptions } from "../../lib/media/engine";
import { SOUND_FORMATS, SOUND_QUALITY, clock, soundSize, type SoundFormat } from "../../lib/media/formats.ts";
import { joinSounds } from "../../lib/media/joinSounds.ts";
import { useMediaSave } from "../../lib/media/useMediaSave";
import { count, formatSize, safeFileName, withoutEnding } from "../../lib/pageOrder";
import { useSounds, type Sound } from "../../lib/useSounds";
import { zipFiles } from "../../lib/zipFiles";

type Level = { label: string; bitrate: number };

type SoundsToolProps = Pick<ToolStartProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  /** What the recordings can become. The first is chosen at the start. */
  formats: SoundFormat[];
  /** The steps of quality to choose from. The one in the middle is chosen at the start. */
  levels?: Level[];
  /** Puts all recordings into one file, one after the other. */
  join?: boolean;
  /** The new file has to be smaller than the original. */
  shrink?: boolean;
  suffix?: string;
};

const VIDEO_KINDS = "MP4, MOV, WebM or MKV";
const SOUND_KINDS = "MP3, WAV, AAC, FLAC or OGG";
const small = "grid size-11 flex-none place-items-center rounded-xl hover:bg-tint disabled:opacity-40";

/** A whole tool that makes sound files from one or more recordings or videos. */
export default function SoundsTool({
  tool, intro, steps, questions, next, formats, levels = Object.values(SOUND_QUALITY), join = false, shrink = false, suffix = "",
}: SoundsToolProps) {
  const isVideoTool = tool.opens === "videos";
  const kinds = isVideoTool ? VIDEO_KINDS : SOUND_KINDS;
  const one = isVideoTool ? "video" : "recording";
  const list = useSounds(kinds);
  const { sounds, add, opening, errors, setErrors } = list;
  const saved = useMediaSave(setErrors);
  const [format, setFormat] = useState(formats[0]);
  const [level, setLevel] = useState(`${levels[1].bitrate}`);
  const [mono, setMono] = useState(false);
  const [sameLoudness, setSameLoudness] = useState(join);
  const [pause, setPause] = useState(0);
  const [typedName, setTypedName] = useState<string | null>(null);
  /** The recording that is being changed. Those before it are done. */
  const [working, setWorking] = useState(0);
  const [playing, setPlaying] = useState<string | null>(null);
  const player = useRef<HTMLAudioElement>(null);
  const accept = FILE_KINDS[tool.opens ?? "sounds"];
  const { getRootProps, getInputProps, open: chooseFiles, isDragActive } = useDropzone({
    accept, noClick: true, noKeyboard: true, disabled: opening !== null || saved.saving,
    onDrop: (accepted, rejected) => void add(accepted, rejected.map(({ file }) => file)),
  });

  const close = () => {
    saved.stop();
    saved.clear();
    list.close();
    setPlaying(null);
    setTypedName(null);
  };

  if (sounds.length === 0) {
    return (
      <ToolStart
        {...{ tool, intro, steps, questions, next }}
        upload={{
          title: `Drop your ${one}s here`, description: `Choose ${join ? "two" : "one"} or more ${kinds} files.`, multiple: true,
          accept, opening, errors, onFiles: add, onCancel: close,
        }}
      />
    );
  }

  const { lossy, name: formatName } = SOUND_FORMATS[format];
  const several = sounds.length > 1;
  const single = join || !several;
  const channelsOf = (sound: Sound) => (mono ? 1 : Math.min(2, sound.channels));
  // One channel needs only half as much.
  const bitrateOf = (channels: number) => Math.max(32000, Number(level) / (channels === 1 ? 2 : 1));
  const optionsOf = (sound: Sound): SoundOptions => ({
    mono, ...(sound.channels > 2 && !mono && { channels: 2 }),
    ...(lossy && { bitrate: bitrateOf(channelsOf(sound)), ...(sound.sampleRate > 48000 && { sampleRate: 48000 }) }),
  });
  const sizeOf = (sound: Sound) => soundSize(format, sound.duration, bitrateOf(channelsOf(sound)), { channels: channelsOf(sound), sampleRate: sound.sampleRate });
  const length = sounds.reduce((sum, { duration }) => sum + duration, 0) + (join ? pause * (sounds.length - 1) : 0);
  const channels = mono ? 1 : 2;
  const size = `About ${formatSize(join
    ? soundSize(format, length, bitrateOf(channels), { channels, sampleRate: 44100 })
    : sounds.reduce((sum, sound) => sum + sizeOf(sound), 0))}`;
  const words = join ? `${count(sounds.length, "recording")}, ${clock(length)}` : count(sounds.length, one);
  const name = typedName ?? (join ? "joined-recording" : several ? "recordings" : withoutEnding(sounds[0].file.name) + suffix);
  const ending = single ? `.${format}` : ".zip";
  const fileName = safeFileName(name, "recording", ending);
  if (saved.finished) {
    return (
      <FinishedView
        tool={tool} {...saved.finished} kind={single ? "recording" : "ZIP file"} fileName={fileName} contents={words}
        pages={[]} backLabel={`Back to the ${one}s`} onBack={saved.clear} onNewFile={close}
      >
        {!single && <p className="text-muted">Open the ZIP file to get your recordings.</p>}
      </FinishedView>
    );
  }

  const save = () => {
    player.current?.pause();
    setWorking(0);
    return saved.save(async (onProgress, signal) => {
      const gainOf = async ({ file }: Sound) => {
        const heard = sameLoudness ? await listen(file, 1, signal) : null;
        return heard ? gainFor(heard) : 1;
      };
      if (join) {
        const files = [];
        for (const sound of sounds) files.push({ file: sound.file, gain: await gainOf(sound) });
        if (signal.aborted) return null;
        return joinSounds(files, pause, format, { mono, ...(lossy && { bitrate: bitrateOf(channels) }) }, onProgress, signal);
      }
      const made: { name: string; data: Blob }[] = [];
      const problems: string[] = [];
      for (const [index, sound] of sounds.entries()) {
        setWorking(index);
        const data = await convertMedia(
          sound.file, { format, sound: { ...optionsOf(sound), gain: await gainOf(sound) } }, (share) => onProgress((index + share) / sounds.length), signal,
        );
        if (signal.aborted) return null;
        if (shrink && data.size >= sound.file.size) problems.push(`${sound.file.name} wouldn't get any smaller. Remove it, or choose a smaller quality.`);
        made.push({ name: `${withoutEnding(sound.file.name)}${suffix}.${format}`, data });
      }
      if (problems.length) {
        setErrors(problems);
        return null;
      }
      return several ? zipFiles(made) : made[0].data;
    });
  };

  const play = ({ id, url }: Sound) => {
    const element = player.current!;
    if (playing === id) {
      element.pause();
      return;
    }
    element.src = url;
    setPlaying(id);
    element.play().catch(() => {
      setPlaying(null);
      setErrors(["This browser can't play this file, but the tool may still be able to change it."]);
    });
  };
  const stateOf = (index: number) => {
    if (!saved.saving || join) return null;
    if (index < working) return <><Check aria-hidden className="size-4 text-success" />Ready</>;
    return index === working ? <><LoaderCircle aria-hidden className="size-4 animate-spin" />Working</> : "Waiting";
  };

  return (
    <WorkArea
      tool={tool} saving={saved.saving} settingsBelow
      settings={(
        <>
          {formats.length > 1 && (
            <Choices
              label="Save as" value={format} onChange={setFormat}
              options={formats.map((value) => ({ value, label: SOUND_FORMATS[value].name, hint: SOUND_FORMATS[value].hint }))}
            />
          )}
          {lossy && (
            <Choices
              label="Quality" columns={levels.length as 3} value={level} onChange={setLevel}
              options={levels.map(({ label, bitrate }) => ({ value: `${bitrate}`, label, hint: `${bitrate / 1000} kbps` }))}
            />
          )}
          {join && (
            <div>
              <span aria-hidden className="mb-1.5 block text-sm font-semibold">Pause between recordings</span>
              <NumberField label="Seconds of pause" suffix="seconds" min={0} max={60} value={pause} onChange={setPause} />
            </div>
          )}
          <div className="flex flex-col gap-4">
            {(join || several) && <Switch label="Same loudness for all" hint="Quiet recordings get louder" checked={sameLoudness} onChange={setSameLoudness} />}
            <Switch label="Turn stereo into mono" hint="Good for talking, half the size" checked={mono} onChange={setMono} />
          </div>
          <div>
            <PanelTitle>{single ? "Your new recording" : "Your new recordings"}</PanelTitle>
            <div className="mt-3"><FileNameField value={name} onChange={setTypedName} extension={ending} /></div>
            <dl className="mt-3">
              <Fact label="Length">{clock(length)}</Fact>
              <Fact label="Size">{size}</Fact>
            </dl>
          </div>
          <Tip icon={Info}>Use only {one}s you own or have permission to use.</Tip>
          <Button onClick={close} className="self-start md:hidden">Start over</Button>
        </>
      )}
      actions={(
        <ActionBar name={`${words} to ${formatName}`} detail={saved.saving ? "Keep this page open" : join && !several ? "Add at least two recordings" : size}>
          {saved.saving
            ? <Button kind="bar-quiet" icon={X} onClick={saved.stop}>Stop</Button>
            : <Button kind="bar-quiet" onClick={close} className={secondAction}>Start over</Button>}
          <SaveButton saving={saved.saving} progress={saved.progress} unit="%" disabled={opening !== null || (join && !several)} onClick={() => void save()}>
            {single ? `Save ${formatName}` : `Save ${count(sounds.length, "file")}`}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section {...getRootProps({ role: "region" })} aria-label={isVideoTool ? "Videos" : "Recordings"} className="relative flex min-w-0 flex-1 flex-col bg-canvas max-md:flex-none">
        <input {...getInputProps({ "aria-label": `Add ${one}s` })} />
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div className="min-h-0 flex-1 px-4 py-5 md:overflow-y-auto lg:px-7 lg:py-7">
          <div className="mx-auto flex max-w-[760px] flex-col gap-4">
            <ol className="flex flex-col gap-3">
              {sounds.map((sound, index) => {
                const isPlaying = playing === sound.id;
                return (
                  <li key={sound.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-surface p-3 shadow-card sm:p-4">
                    <ToolIcon icon={tool.icon} material={tool.material} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold" title={sound.file.name}>{join && `${index + 1}. `}{sound.file.name}</p>
                      <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
                        {stateOf(index) ?? <>{clock(sound.duration)}, {formatSize(sound.file.size)}{!join && ` to about ${formatSize(sizeOf(sound))}`}</>}
                      </p>
                    </div>
                    <div className="flex max-sm:w-full max-sm:justify-end">
                      <button type="button" className={small} aria-label={`${isPlaying ? "Stop" : "Play"} ${sound.file.name}`} title={isPlaying ? "Stop" : "Play"} onClick={() => play(sound)}>
                        {isPlaying ? <Pause aria-hidden className="size-5" /> : <Play aria-hidden className="size-5" />}
                      </button>
                      {join && (
                        <>
                          <button type="button" className={small} aria-label={`Move ${sound.file.name} up`} title="Up" disabled={index === 0 || saved.saving} onClick={() => list.move(sound.id, "earlier")}><ArrowUp aria-hidden className="size-5" /></button>
                          <button type="button" className={small} aria-label={`Move ${sound.file.name} down`} title="Down" disabled={index === sounds.length - 1 || saved.saving} onClick={() => list.move(sound.id, "later")}><ArrowDown aria-hidden className="size-5" /></button>
                        </>
                      )}
                      <button
                        type="button" className={small} aria-label={`Remove ${sound.file.name}`} title="Remove" disabled={saved.saving}
                        onClick={() => {
                          if (isPlaying) player.current?.pause();
                          list.remove(sound.id);
                        }}
                      >
                        <Trash2 aria-hidden className="size-5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            <button
              type="button" onClick={chooseFiles} disabled={opening !== null || saved.saving}
              className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-dashed border-control font-semibold hover:bg-tint disabled:opacity-60"
            >
              {opening ? <><LoaderCircle aria-hidden className="size-5 animate-spin" /><span className="truncate">Opening {opening}</span></> : <><Plus aria-hidden className="size-5" />Add {one}s</>}
            </button>
          </div>
        </div>
        <audio ref={player} onPause={() => setPlaying(null)} onEnded={() => setPlaying(null)} className="hidden" />
        {isDragActive && <div className="absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-brand bg-tint font-display text-3xl font-semibold">Let go to add these {one}s</div>}
      </section>
    </WorkArea>
  );
}
