export default function VotePage() {
    return (
      <div className="container mx-auto px-4 py-24 min-h-screen">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl font-bold mb-6 text-foreground">التصويتات العامة</h1>
          <p className="text-muted-foreground text-lg mb-12">
            شارك برأيك في القضايا المجتمعية الحالية. صوتك يساهم في التغيير.
          </p>
          
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {/* Dummy Poll Cards */}
              {[1, 2, 3].map((i) => (
                  <div key={i} className="border border-border rounded-xl p-6 bg-card text-card-foreground shadow-sm text-right hover:border-primary/50 transition-colors">
                      <div className="text-primary text-sm font-medium mb-2">تصويت عام</div>
                      <h3 className="text-xl font-bold mb-3">تطوير الحديقة المركزية #{i}</h3>
                      <p className="text-muted-foreground text-sm mb-6">
                          ما رأيك في المخطط المقترح لتطوير المنطقة الخضراء وإضافة مسارات للمشي؟
                      </p>
                      <button className="w-full py-2 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors">
                          عرض التفاصيل
                      </button>
                  </div>
              ))}
          </div>
        </div>
      </div>
    );
  }
  
