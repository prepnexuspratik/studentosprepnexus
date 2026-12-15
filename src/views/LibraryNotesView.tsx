import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import { useStudentOs } from '../context/StudentOsContext';
import { BookStatus, JournalKind } from '../types/studentOs';

export const LibraryNotesView: React.FC = () => {
  const {
    journalNotes,
    books,
    subjects,
    selectedDate,
    addJournalNote,
    deleteJournalNote,
    addBook,
    editBook,
    deleteBook,
  } = useStudentOs();

  const [tab, setTab] = useState<'journal' | 'books'>('journal');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | JournalKind>('all');

  // Journal / Note form
  const [kind, setKind] = useState<JournalKind>('journal');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTag, setNoteTag] = useState('');

  // Book form
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookPages, setBookPages] = useState(250);
  const [bookNotes, setBookNotes] = useState('');

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return journalNotes.filter((n) => {
      if (kindFilter !== 'all' && n.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.subjectTag.toLowerCase().includes(q) ||
        n.dateKey.includes(q)
      );
    });
  }, [journalNotes, kindFilter, search]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    await addJournalNote({
      dateKey: selectedDate,
      kind,
      title: noteTitle.trim(),
      content: noteContent.trim(),
      subjectTag: noteTag,
    });
    setNoteTitle('');
    setNoteContent('');
  };

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim() || !bookAuthor.trim()) return;
    await addBook({
      title: bookTitle.trim(),
      author: bookAuthor.trim(),
      totalPages: Math.max(1, bookPages),
      pagesRead: 0,
      status: 'reading',
      notes: bookNotes.trim(),
    });
    setBookTitle('');
    setBookAuthor('');
    setBookNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            Journal, Notes & Book Tracker
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Personal diary entries, searchable study notes, and independent reading log
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('journal')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              tab === 'journal'
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Journal & Notes
          </button>
          <button
            type="button"
            onClick={() => setTab('books')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              tab === 'books'
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Book Reading Tracker
          </button>
        </div>
      </div>

      {tab === 'journal' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddNote}
            className="lg:col-span-5 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display font-semibold text-base">Write Entry ({selectedDate})</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Type</label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as JournalKind)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                >
                  <option value="journal">Personal Journal</option>
                  <option value="note">Study Note</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tag / Subject</label>
                <select
                  value={noteTag}
                  onChange={(e) => setNoteTag(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                >
                  <option value="">Personal</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                required
                maxLength={160}
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Entry title..."
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Content</label>
              <textarea
                rows={5}
                required
                maxLength={4000}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Capture thoughts, reflections, or concise study summaries..."
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Save Entry
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search journal entries & notes..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                />
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg self-start">
                {(['all', 'journal', 'note'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(k)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
                      kindFilter === k
                        ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredNotes.length === 0 ? (
                <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No entries match your search.
                </div>
              ) : (
                filteredNotes.map((entry) => (
                  <article
                    key={entry.id}
                    className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums">{entry.dateKey}</span> ·{' '}
                          <span className="capitalize">{entry.kind}</span>
                          {entry.subjectTag ? ` · ${entry.subjectTag}` : ''}
                        </div>
                        <h3 className="font-display font-semibold text-base mt-0.5">
                          {entry.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteJournalNote(entry.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {entry.content}
                    </p>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddBook}
            className="lg:col-span-4 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display font-semibold text-base">Add Book</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Book Title</label>
              <input
                type="text"
                required
                maxLength={160}
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Author</label>
              <input
                type="text"
                required
                maxLength={120}
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Total Pages</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={bookPages}
                onChange={(e) => setBookPages(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Key Takeaways / Notes</label>
              <textarea
                rows={3}
                maxLength={1500}
                value={bookNotes}
                onChange={(e) => setBookNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold"
            >
              Add to Reading List
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {books.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No books added yet.
              </div>
            ) : (
              books.map((book) => {
                const pct = Math.min(
                  100,
                  Math.round((book.pagesRead / Math.max(1, book.totalPages)) * 100)
                );
                return (
                  <div
                    key={book.id}
                    className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <BookOpen className="w-5 h-5 text-[#CA8A04] dark:text-[#FACC15] mt-0.5 shrink-0" />
                        <div>
                          <h3 className="font-display font-semibold text-base">{book.title}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {book.author} · {book.status}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteBook(book.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Delete book"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>
                          {book.pagesRead} / {book.totalPages} pages
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0F172A] dark:bg-[#FACC15] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          void editBook({
                            ...book,
                            pagesRead: Math.min(book.totalPages, book.pagesRead + 10),
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        +10 Pages
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void editBook({
                            ...book,
                            pagesRead: Math.min(book.totalPages, book.pagesRead + 25),
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        +25 Pages
                      </button>
                      <select
                        value={book.status}
                        onChange={(e) =>
                          void editBook({ ...book, status: e.target.value as BookStatus })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs"
                      >
                        <option value="reading">Reading</option>
                        <option value="paused">Paused</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>

                    {book.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                        {book.notes}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
