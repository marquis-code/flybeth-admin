<template>
  <div class="cap">
    <!-- Toolbar -->
    <div class="toolbar" role="toolbar" aria-label="Caption formatting">
      <div class="group">
        <button type="button" class="tool" title="Bold (Unicode)" @mousedown.prevent @click="wrap('bold')"><strong>B</strong></button>
        <button type="button" class="tool" title="Italic (Unicode)" @mousedown.prevent @click="wrap('italic')"><em>I</em></button>
        <button type="button" class="tool" title="Remove styling" @mousedown.prevent @click="stripStyling">Tt</button>
      </div>

      <div class="group">
        <button type="button" class="tool" title="Insert line break divider" @mousedown.prevent @click="insert('\n\n— — —\n\n')">—</button>
        <button type="button" class="tool" title="Bullet list" @mousedown.prevent @click="insert('\n• ')">•</button>
        <button type="button" class="tool" title="Insert hashtags" @mousedown.prevent @click="insertHashtags">#</button>
        <button type="button" class="tool" title="Insert link" @mousedown.prevent @click="insert(shareUrl)">🔗</button>
      </div>

      <div class="group emoji-group">
        <button type="button" class="tool" title="Emoji" @mousedown.prevent @click="showEmoji = !showEmoji">😊</button>
        <div v-if="showEmoji" class="emoji-panel">
          <button
            v-for="emoji in emojis"
            :key="emoji"
            type="button"
            class="emoji"
            @mousedown.prevent
            @click="insert(emoji); showEmoji = false"
          >{{ emoji }}</button>
        </div>
      </div>

      <div class="spacer" />

      <button type="button" class="tool text" @click="resetCaption">Reset</button>
      <button type="button" class="tool text" @click="copy">Copy</button>
    </div>

    <!-- Editor + preview -->
    <div class="panes">
      <div class="pane">
        <textarea
          ref="editor"
          :value="modelValue"
          class="editor"
          spellcheck="true"
          placeholder="Write your caption…"
          @input="onInput"
          @keydown.ctrl.b.prevent="wrap('bold')"
          @keydown.meta.b.prevent="wrap('bold')"
          @keydown.ctrl.i.prevent="wrap('italic')"
          @keydown.meta.i.prevent="wrap('italic')"
        />
        <div class="counts">
          <span
            v-for="limit in limits"
            :key="limit.key"
            class="count"
            :class="{ over: counts[limit.key] > limit.max, warn: counts[limit.key] > limit.max * 0.9 }"
            :title="`${limit.label} limit: ${limit.max.toLocaleString()}`"
          >{{ limit.label }} {{ counts[limit.key].toLocaleString() }}/{{ limit.max.toLocaleString() }}</span>
        </div>
      </div>

      <div class="pane preview-pane">
        <p class="preview-label">Preview</p>
        <div class="ig">
          <div class="ig-head">
            <span class="avatar">F</span>
            <div>
              <strong>flybeth</strong>
              <small>Sponsored</small>
            </div>
          </div>
          <img v-if="image" :src="image" alt="" class="ig-img" />
          <div class="ig-actions">
            <span>♡</span><span>💬</span><span>➤</span>
          </div>
          <p class="ig-caption"><strong>flybeth</strong> <span class="ig-text">{{ modelValue }}</span></p>
        </div>
      </div>
    </div>

    <p v-if="notice" class="notice">{{ notice }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';

const props = defineProps<{
  modelValue: string;
  original: string;
  hashtags?: string;
  shareUrl: string;
  image?: string;
}>();

const emit = defineEmits<{ 'update:modelValue': [string] }>();

const editor = ref<HTMLTextAreaElement | null>(null);
const showEmoji = ref(false);
const notice = ref('');

const emojis = ['✈️', '🌴', '🏝️', '🌍', '🧳', '🗺️', '📸', '✨', '🔥', '💫', '❤️', '🙌', '🎉', '🌅', '🏔️', '🐘', '🦁', '🍹', '🛫', '💺'];

const limits = [
  { key: 'instagram', label: 'Instagram', max: 2200 },
  { key: 'x', label: 'X', max: 280 },
  { key: 'linkedin', label: 'LinkedIn', max: 3000 },
  { key: 'telegram', label: 'Telegram', max: 1024 },
];

const counts = computed(() => {
  const length = (props.modelValue || '').length;
  return { instagram: length, x: length, linkedin: length, telegram: length };
});

const chars = (() => {
  const bold = '𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇';
  return { bold };
})();

const onInput = (event: Event) => {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value);
};

const flash = (message: string) => {
  notice.value = message;
  setTimeout(() => (notice.value = ''), 1800);
};

const insert = async (text: string) => {
  const el = editor.value;
  if (!el) return;
  const start = el.selectionStart ?? props.modelValue.length;
  const end = el.selectionEnd ?? start;
  const next = props.modelValue.slice(0, start) + text + props.modelValue.slice(end);
  emit('update:modelValue', next);
  await nextTick();
  el.focus();
  el.setSelectionRange(start + text.length, start + text.length);
};

/** Unicode bold/italic — the only styling Instagram and X actually render. */
const wrap = async (style: 'bold' | 'italic') => {
  const el = editor.value;
  if (!el) return;
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
  if (start === end) {
    insert(style === 'bold' ? '𝗕𝗼𝗹𝗱 𝘁𝗲𝘅𝘁' : '𝘐𝘵𝘢𝘭𝘪𝘤 𝘵𝘦𝘹𝘵');
    return;
  }
  const selected = props.modelValue.slice(start, end);
  const converted = style === 'bold' ? toBold(selected) : toItalic(selected);
  const next = props.modelValue.slice(0, start) + converted + props.modelValue.slice(end);
  emit('update:modelValue', next);
  await nextTick();
  el.focus();
  el.setSelectionRange(start, start + converted.length);
};

const toBold = (text: string) =>
  text.replace(/[A-Za-z0-9]/g, (char) => {
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d5d4 + (code - 65));
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d5ee + (code - 97));
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1d7ec + (code - 48));
    return char;
  });

const toItalic = (text: string) =>
  text.replace(/[A-Za-z]/g, (char) => {
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d608 + (code - 65));
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d622 + (code - 97));
    return char;
  });

const stripStyling = () => {
  const plain = (props.modelValue || '')
    .replace(/[\u{1d5d4}-\u{1d5ff}\u{1d7ec}-\u{1d7f5}]/gu, (char) => {
      const code = char.codePointAt(0)!;
      if (code >= 0x1d5d4 && code <= 0x1d5ed) return String.fromCharCode(65 + (code - 0x1d5d4));
      if (code >= 0x1d5ee && code <= 0x1d607) return String.fromCharCode(97 + (code - 0x1d5ee));
      return String.fromCharCode(48 + (code - 0x1d7ec));
    })
    .replace(/[\u{1d608}-\u{1d633}]/gu, (char) => {
      const code = char.codePointAt(0)!;
      if (code >= 0x1d608 && code <= 0x1d621) return String.fromCharCode(65 + (code - 0x1d608));
      return String.fromCharCode(97 + (code - 0x1d622));
    });
  emit('update:modelValue', plain);
  flash('Styling removed');
};

const insertHashtags = () => {
  const tags = props.hashtags || '';
  if (!tags) return flash('No hashtags to add');
  if ((props.modelValue || '').includes(tags)) return flash('Hashtags already added');
  insert(`\n\n${tags}`);
};

const resetCaption = () => {
  emit('update:modelValue', props.original);
  flash('Restored the suggested caption');
};

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.modelValue || '');
    flash('Caption copied');
  } catch {
    flash('Copy failed — select and copy manually');
  }
};
</script>

<style scoped>
.cap { border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background: #fff; }
.toolbar { display: flex; align-items: center; gap: 6px; padding: 8px; border-bottom: 1px solid #e5e7eb; background: #f9fafb; flex-wrap: wrap; }
.group { display: flex; gap: 2px; padding-right: 6px; border-right: 1px solid #e5e7eb; }
.group:last-of-type { border-right: 0; }
.tool { height: 30px; min-width: 30px; padding: 0 7px; border-radius: 6px; border: 1px solid transparent; background: transparent; font-size: 13px; font-weight: 700; color: #374151; cursor: pointer; }
.tool:hover { background: #fff; border-color: #e5e7eb; color: #0d1dad; }
.tool.text { font-weight: 700; font-size: 12px; }
.spacer { flex: 1; }
.emoji-group { position: relative; border-right: 0; }
.emoji-panel { position: absolute; z-index: 20; top: 36px; left: 0; width: 208px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 2px; padding: 8px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; box-shadow: 0 12px 28px -12px rgba(15, 23, 42, .25); }
.emoji { border: 0; background: transparent; font-size: 18px; padding: 4px; border-radius: 6px; cursor: pointer; }
.emoji:hover { background: #f3f4f6; }
.panes { display: grid; grid-template-columns: 1.35fr .85fr; gap: 0; }
.pane { min-width: 0; }
.pane:first-child { border-right: 1px solid #e5e7eb; }
.editor { width: 100%; min-height: 168px; max-height: 260px; border: 0; outline: none; resize: vertical; padding: 12px 14px; font-size: 13.5px; line-height: 1.65; color: #1f2937; font-family: inherit; }
.counts { display: flex; gap: 10px; flex-wrap: wrap; padding: 6px 14px 10px; border-top: 1px dashed #eef0f4; }
.count { font-size: 10.5px; font-weight: 700; color: #9ca3af; }
.count.warn { color: #b45309; }
.count.over { color: #dc2626; }
.preview-pane { padding: 10px 12px 12px; background: #fafafa; }
.preview-label { font-size: 10px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #9ca3af; margin: 0 0 8px; }
.ig { background: #fff; border: 1px solid #efefef; border-radius: 10px; overflow: hidden; }
.ig-head { display: flex; align-items: center; gap: 8px; padding: 8px 10px; }
.avatar { height: 24px; width: 24px; border-radius: 999px; background: #0d1dad; color: #fff; display: grid; place-items: center; font-size: 11px; font-weight: 900; }
.ig-head strong { display: block; font-size: 11.5px; color: #111827; }
.ig-head small { font-size: 9.5px; color: #9ca3af; }
.ig-img { width: 100%; height: 96px; object-fit: cover; display: block; }
.ig-actions { display: flex; gap: 10px; padding: 8px 10px 2px; font-size: 13px; color: #374151; }
.ig-caption { margin: 0; padding: 2px 10px 10px; font-size: 11px; line-height: 1.55; color: #111827; white-space: pre-wrap; word-break: break-word; max-height: 132px; overflow: auto; }
.ig-text { color: #374151; }
.notice { margin: 0; padding: 7px 12px; background: #ecfdf5; color: #0f7b52; font-size: 11.5px; font-weight: 700; }
@media (max-width: 720px) { .panes { grid-template-columns: 1fr; } .pane:first-child { border-right: 0; border-bottom: 1px solid #e5e7eb; } }
</style>
