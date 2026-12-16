import {
  TextB, TextItalic, TextUnderline, TextStrikethrough,
  TextHOne, TextHTwo, TextHThree, ListBullets, ListNumbers,
  CheckSquare, Quotes, Code, CodeBlock, Link, Highlighter,
  ArrowCounterClockwise, ArrowClockwise, Minus, Image,
  TextAlignLeft, TextAlignCenter, TextAlignRight, TextAlignJustify
} from '@phosphor-icons/react'
import { useState } from 'react'
import LinkPopover from './LinkPopover'

export default function EditorToolbar({ editor }) {
  const [linkOpen, setLinkOpen] = useState(false)
  if (!editor) return null

  const readAsDataURL = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

  const insertImages = async (e) => {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'))
    e.target.value = ''
    if (!files.length || !editor) return
    for (const file of files) {
      try {
        const src = await readAsDataURL(file)
        editor.chain().focus().insertContent([
          { type: 'image', attrs: { src, alt: file.name } },
          { type: 'paragraph' },
        ]).run()
      } catch (err) {
        console.error('Failed to read image file:', file.name, err)
      }
    }
  }

  const ToolBtn = ({ onClick, active, disabled, title, children }) => (
    <button
      onMouseDown={e => { e.preventDefault(); if (!disabled) onClick() }}
      title={title}
      aria-label={title}
      disabled={disabled}
      className={`w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed [&>svg]:w-4 [&>svg]:h-4 ${
        active
          ? 'bg-brown-100 dark:bg-brown-950 [&>svg]:!text-brown-700 dark:[&>svg]:!text-brown-400'
          : 'hover:bg-gray-100 dark:hover:bg-white/[0.06] [&>svg]:!text-pencil dark:[&>svg]:!text-gray-400'
      }`}
    >
      {children}
    </button>
  )

  const Divider = () => <div className="w-px h-4 flex-shrink-0 bg-gray-200 dark:bg-gray-800 mx-1.5" />

  // window.prompt isn't supported in Electron — use the in-app popover.
  const setLink = () => setLinkOpen(true)

  return (
    // Quiet single row, aligned to the 680px writing column (40px side padding,
    // minus the 6px button inset so icons line up with the text edge).
    <div className="flex-shrink-0">
    <div className="mx-auto flex items-center gap-px px-[34px] py-1 overflow-x-auto" style={{ maxWidth: 760, scrollbarWidth: 'none' }}>
      <ToolBtn onClick={() => editor.chain().focus().undo().run()} active={false} disabled={!editor.can().undo()} title="Undo (Ctrl+Z)">
        <ArrowCounterClockwise className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().redo().run()} active={false} disabled={!editor.can().redo()} title="Redo (Ctrl+Shift+Z)">
        <ArrowClockwise className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <Divider />
      <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive('heading', { level: 1 })} title="Heading 1">
        <TextHOne className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Heading 2">
        <TextHTwo className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive('heading', { level: 3 })} title="Heading 3">
        <TextHThree className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <Divider />
      <ToolBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold (Ctrl+B)">
        <TextB className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic (Ctrl+I)">
        <TextItalic className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')} title="Underline (Ctrl+U)">
        <TextUnderline className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive('strike')} title="Strikethrough">
        <TextStrikethrough className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleHighlight().run()} active={editor.isActive('highlight')} title="Highlight">
        <Highlighter className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <Divider />
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })} title="Align left">
        <TextAlignLeft className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })} title="Align centre">
        <TextAlignCenter className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign('right').run()} active={editor.isActive({ textAlign: 'right' })} title="Align right">
        <TextAlignRight className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign('justify').run()} active={editor.isActive({ textAlign: 'justify' })} title="Justify">
        <TextAlignJustify className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <Divider />
      <ToolBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bulleted list">
        <ListBullets className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered list">
        <ListNumbers className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleTaskList().run()} active={editor.isActive('taskList')} title="Checklist">
        <CheckSquare className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <Divider />
      <ToolBtn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')} title="Blockquote">
        <Quotes className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive('code')} title="Inline code">
        <Code className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')} title="Code block">
        <CodeBlock className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={setLink} active={editor.isActive('link')} title="Link">
        <Link className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} active={false} title="Divider">
        <Minus className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
      </ToolBtn>
      <label title="Insert images" aria-label="Insert images" className="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-md transition-colors cursor-pointer hover:bg-gray-100 dark:hover:bg-white/[0.06]">
        <Image className="w-5 h-5 text-ink dark:text-[#ece8e1]" />
        <input type="file" accept="image/*" multiple className="hidden" onChange={insertImages} />
      </label>
    </div>
    {linkOpen && <LinkPopover editor={editor} onClose={() => setLinkOpen(false)} />}
    </div>
  )
}
