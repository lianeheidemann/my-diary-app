/* Voice recording for the editor: the microphone records up to VOICE_MAX_MS; "Stop and insert" hands the recording
   over as a data: URL (stored like a photo with store.saveImage and placed as audio[data-audio]). */
const VOICE_MAX_MS = 5 * 60 * 1000;   // longest voice recording (5 minutes)
const VOICE_BITRATE = 32000;           // speech quality, about 240 KB a minute

/** Wires the record button and the recording bar (#voice-rec, #voice-bar, #voice-time, #voice-stop, #voice-cancel).
    `onRecorded(dataUrl)` runs after "Stop and insert" (or the time limit). Returns stop(keep): ends a recording. */
function mountVoiceRecorder(onRecorded) {
  const voiceBtn = document.getElementById('voice-rec');
  const voiceBar = document.getElementById('voice-bar');
  const voiceTime = document.getElementById('voice-time');
  let rec = null;
  const showTime = () => {
    const s = Math.floor((Date.now() - rec.start) / 1000);
    voiceTime.textContent = tf('voice.recording', { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` });
  };
  const stopVoice = keep => { if (rec && rec.recorder.state !== 'inactive') { rec.keep = keep; rec.recorder.stop(); } };
  const toDataUrl = blob => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(blob); });
  voiceBtn.addEventListener('click', async () => {
    if (rec) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast(t('voice.unsupported')); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (err) { toast(t('voice.denied')); return; }
    const chunks = [];
    const recorder = new MediaRecorder(stream, { audioBitsPerSecond: VOICE_BITRATE });
    rec = { recorder, start: Date.now(), keep: false };
    rec.tick = setInterval(showTime, 500);
    rec.limit = setTimeout(() => stopVoice(true), VOICE_MAX_MS);
    recorder.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    recorder.onstop = async () => {
      stream.getTracks().forEach(track => track.stop());
      clearInterval(rec.tick);
      clearTimeout(rec.limit);
      const keep = rec.keep;
      rec = null;
      voiceBar.hidden = true;
      voiceBtn.disabled = false;
      if (!keep || !chunks.length || !document.contains(voiceBtn)) return;
      try {
        await onRecorded(await toDataUrl(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })));
      } catch (err) {
        toast(t('voice.failed'));
      }
    };
    recorder.start(1000);
    showTime();
    voiceBar.hidden = false;
    voiceBtn.disabled = true;
  });
  document.getElementById('voice-stop').addEventListener('click', () => stopVoice(true));
  document.getElementById('voice-cancel').addEventListener('click', () => stopVoice(false));
  return stopVoice;
}

/** HTML of the recording bar and of the record button (for the attach row). */
const voiceBarHtml = () => `<div class="voice-bar" id="voice-bar" hidden><span class="voice-dot" aria-hidden="true"></span><span class="voice-time" id="voice-time" role="status"></span>
        <button class="btn" type="button" id="voice-cancel">${t('action.cancel')}</button><button class="btn-primary" type="button" id="voice-stop">${t('voice.stop')}</button></div>`;
const voiceButtonHtml = () => `<button class="attach" type="button" id="voice-rec" aria-label="${t('voice.record')}" title="${t('voice.record')}">${I('mic')}</button>`;
