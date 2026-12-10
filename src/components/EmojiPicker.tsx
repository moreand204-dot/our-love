import { useState } from 'react'
import Emo from './Emo'
const CATS: { icon: string; list: string }[] = [
  { icon: '😀', list: '😀 😃 😄 😁 😆 😅 😂 🤣 🥲 ☺️ 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫣 🤭 🫢 🤫 🫡 🤐 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤧 😷 🤒 🤕 🥴 🤠 😈 👿 💀 ☠️ 🤡 👻 👽 🤖' },
  { icon: '❤️', list: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 ❤️‍🩹 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ♥️ 💋 💌 💐 🌹 🥀 🌷 🌸 🌺 🌼 🌻 ✨ 🌟 ⭐ 💫 🔥 🎀 💍 💎 🕊️ 🦋 🍓 🍒 🍫 🍰 🎂 🧸 🎁 🎈 🎉 🥂 🌙 🌈 ☀️ ☁️ 💭' },
  { icon: '👍', list: '👍 👎 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐️ 🖖 👋 🤝 🙏 ✍️ 💅 👏 🙌 🫶 👐 🤲 💪 🫂 👀 👁️ 👅 👄 🫦 🧠 🦷 🦴 👣' },
  { icon: '🐱', list: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🐙 🦑 🐠 🐬 🐳 🦈 🐘 🦒 🐪 🦘' },
  { icon: '🍕', list: '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🍔 🍟 🍕 🌭 🥪 🌮 🌯 🥙 🍳 🥗 🍝 🍜 🍣 🍤 🍦 🍧 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 ☕ 🍵 🧃 🥤 🍹 🍷 🍺' },
  { icon: '⚽', list: '⚽ 🏀 🏈 ⚾ 🎾 🏐 🎱 🏓 🥊 🎮 🕹️ 🎯 🎲 🎵 🎶 🎤 🎧 🎸 🎹 🥁 🎬 📷 📱 💻 ⌚ 📚 ✈️ 🚗 🚕 🏍️ 🚀 🏠 🏝️ 🌍 🗺️ ⏰ 💡 🔑 🔒 🎁 💰 🛍️' },
]
/** لوحة إيموجي — بتعرض إيموجي جهازك الأصلي (زي ما واتساب بيعمل) */
export default function EmojiPicker({ onPick }: { onPick: (e: string) => void }) {
  const [c, setC] = useState(0)
  return (
    <div className="emoji-panel glass rounded-none px-2 pt-2 pb-1">
      <div className="grid grid-cols-8 gap-0.5 h-44 overflow-y-auto content-start">{CATS[c].list.split(' ').map((e, i) => <button type="button" key={i} onClick={() => onPick(e)} className="text-[26px] leading-none h-10 rounded-lg active:bg-white/15"><Emo>{e}</Emo></button>)}</div>
      <div className="flex justify-around pt-1 border-t border-white/10">{CATS.map((k, i) => <button type="button" key={i} onClick={() => setC(i)} className={`text-xl p-1.5 rounded-lg ${i === c ? 'bg-white/15' : 'opacity-60'}`}><Emo>{k.icon}</Emo></button>)}</div>
    </div>)
}
