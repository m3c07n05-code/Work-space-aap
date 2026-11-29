import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Award, Globe, Users, Heart } from 'lucide-react';
import { motion } from 'framer-motion';

const values = [
  { icon: Award, title: "Quality First", desc: "Every item and procedure goes through a rigorous quality assessment before publication." },
  { icon: Globe, title: "Systematic Workflow", desc: "We align standard processes from WORK 1 through WORK 9 to ensure transparent tracking." },
  { icon: Users, title: "Community & Team", desc: "Building a cohesive network for operations, customers, and document officers." },
  { icon: Heart, title: "Craftsmanship", desc: "Dedicated to precision, reliable results, and seamless online experiences." },
];

export default function About() {
  return (
    <div className="pt-24 pb-16">
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="mb-4">
          <Link
            to="/"
            className="text-xs font-semibold text-muted-foreground hover:text-primary inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> กลับหน้าหลัก CRD WEB
          </Link>
        </div>
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-display text-4xl md:text-6xl font-bold leading-tight">
              Redefining <br />
              <span className="text-primary">Modern</span> Commerce & Workflow
            </h1>
            <p className="text-muted-foreground text-lg mt-6 leading-relaxed max-w-lg">
              Nexora is more than a store — it's a curated experience. We handpick every product and process to ensure it meets our uncompromising standards of quality, design, and innovation.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-8">
              <Link to="/">
                <Button className="rounded-2xl h-14 px-8 text-base font-semibold gap-2 cursor-pointer">
                  เปิดศูนย์ปฏิบัติงาน WORK 1–9 <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/work/1/plan">
                <Button variant="outline" className="rounded-2xl h-14 px-6 text-base font-semibold gap-2 cursor-pointer">
                  ดูแผนงาน Blueprint
                </Button>
              </Link>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <img
              src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80"
              alt="Our office"
              className="rounded-3xl shadow-2xl w-full"
            />
          </motion.div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl font-bold">Our Values</h2>
            <p className="text-muted-foreground mt-2">What drives everything we do</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((v, i) => (
              <motion.div
                key={v.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-card p-6 rounded-3xl border border-border/50 hover:shadow-lg transition-shadow"
              >
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                  <v.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">{v.title}</h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{v.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "50K+", label: "Happy Customers" },
              { value: "9 Processes", label: "Active Workflows" },
              { value: "200+", label: "Partner Brands" },
              { value: "99.8%", label: "On-time SLA" },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <p className="font-display text-4xl md:text-5xl font-bold text-primary">{s.value}</p>
                <p className="text-muted-foreground text-sm mt-2">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-foreground text-background rounded-3xl p-8 md:p-16 text-center">
            <h2 className="font-display text-3xl md:text-4xl font-bold">Ready to discover something extraordinary?</h2>
            <p className="text-background/60 mt-4 max-w-lg mx-auto">
              Join thousands of discerning customers and specialists who trust Nexora for premium quality and organized workflows.
            </p>
            <Link to="/">
              <Button className="mt-8 rounded-2xl h-14 px-10 text-base font-semibold bg-background text-foreground hover:bg-background/90 gap-2 cursor-pointer">
                Start Browsing <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
