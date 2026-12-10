import { useState } from "react";
import { Calendar, User, ArrowLeft, Newspaper, Search } from "lucide-react";
import { useSiteData, resolveAssetUrl } from "../context/SiteDataContext";
import { NewsPost } from "../types";

export default function NewsView({ setView }: { setView: (v: string) => void }) {
  const { news } = useSiteData();
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const categories = ["All", ...Array.from(new Set(news.map((n) => n.category)))];

  const filtered = news.filter((post) => {
    const matchesCat = activeCategory === "All" || post.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      !q ||
      post.title.toLowerCase().includes(q) ||
      post.summary.toLowerCase().includes(q) ||
      post.content.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="bg-white text-[#0C4D69] min-h-screen pb-20">
      <section className="py-14 bg-[#0C4D69]/5 border-b border-[#0C4D69]/15 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-widest text-[#0C4D69] font-extrabold block">
              corporate announcements
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              {selectedPost ? selectedPost.title : "En-Tech S.C News & Updates"}
            </h1>
            <p className="text-xs text-[#0C4D69]/75 max-w-xl">
              Official press releases, engineering milestones, and service updates from En-Tech S.C.
            </p>
          </div>
          {selectedPost ? (
            <button
              onClick={() => setSelectedPost(null)}
              className="inline-flex items-center gap-2 px-4 py-2 border-2 border-[#0C4D69] rounded-xl text-xs font-bold hover:bg-[#0C4D69]/5 cursor-pointer self-start"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to All News
            </button>
          ) : (
            <button
              onClick={() => setView("home")}
              className="inline-flex items-center gap-2 px-4 py-2 border-2 border-[#0C4D69] rounded-xl text-xs font-bold hover:bg-[#0C4D69]/5 cursor-pointer self-start"
            >
              Back to Home
            </button>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {selectedPost ? (
          <article className="max-w-4xl mx-auto bg-white border-2 border-[#0C4D69]/20 rounded-2xl overflow-hidden shadow-lg">
            {selectedPost.imageUrl && (
              <img
                src={resolveAssetUrl(selectedPost.imageUrl)}
                alt={selectedPost.title}
                className="w-full h-72 object-cover border-b border-[#0C4D69]/15"
              />
            )}
            <div className="p-6 sm:p-10 space-y-6">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#0C4D69]/75">
                <span className="px-2.5 py-1 rounded bg-[#0C4D69] text-white font-bold uppercase text-[10px]">
                  {selectedPost.category}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(selectedPost.publishedAt).toLocaleDateString()}
                </span>
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  {selectedPost.authorName}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0C4D69]">{selectedPost.title}</h2>
              <p className="text-sm font-bold text-[#0C4D69]/90 leading-relaxed border-l-4 border-[#0C4D69] pl-4">
                {selectedPost.summary}
              </p>
              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedPost.content}
              </div>
            </div>
          </article>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#0C4D69]/15 pb-4">
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      activeCategory === cat
                        ? "bg-[#0C4D69] text-white"
                        : "border border-[#0C4D69]/25 text-[#0C4D69] hover:bg-[#0C4D69]/5"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search news..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border-2 border-[#0C4D69]/25 rounded-xl text-xs focus:outline-none focus:border-[#0C4D69]"
                />
                <Search className="w-3.5 h-3.5 text-[#0C4D69]/60 absolute left-3 top-2.5" />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="text-center py-20 space-y-3">
                <Newspaper className="w-10 h-10 mx-auto text-[#0C4D69]/40" />
                <p className="text-sm font-bold text-[#0C4D69]/70">No news articles match your criteria.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {filtered.map((post) => (
                  <div
                    key={post.id}
                    className="bg-white border-2 border-[#0C4D69]/20 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#0C4D69] hover:shadow-lg transition-all"
                  >
                    <div>
                      <img
                        src={resolveAssetUrl(post.imageUrl)}
                        alt={post.title}
                        className="w-full h-44 object-cover"
                      />
                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#0C4D69]/70">
                          <span className="px-2 py-0.5 bg-[#0C4D69]/10 text-[#0C4D69] rounded font-bold uppercase">
                            {post.category}
                          </span>
                          <span>{new Date(post.publishedAt).toLocaleDateString()}</span>
                        </div>
                        <h3 className="text-base font-extrabold text-[#0C4D69] line-clamp-2">{post.title}</h3>
                        <p className="text-xs text-[#0C4D69]/80 line-clamp-3 leading-relaxed">
                          {post.summary}
                        </p>
                      </div>
                    </div>
                    <div className="p-5 pt-0">
                      <button
                        onClick={() => {
                          setSelectedPost(post);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="w-full py-2.5 bg-[#0C4D69] hover:bg-[#083447] text-white font-bold rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        Read Full Article
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
