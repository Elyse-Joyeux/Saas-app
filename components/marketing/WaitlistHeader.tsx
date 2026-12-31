import Brand from "@/components/Brand";

export default function WaitlistHeader() {
  return (
    <header className="navbar sticky top-0 z-30">
      <Brand href="/waitlist" />
      <a href="/waitlist#join" className="btn-primary">
        Join the waitlist
      </a>
    </header>
  );
}
