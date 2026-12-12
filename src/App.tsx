import React from "react";
import { useEffect } from "react";
import Navbar from "./components/Navbar";
import Lenis from "lenis";
import { Toaster } from "sonner";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./Pages/AppLayout";
import LawyerPortal from "./Pages/LawyerPortal";
import Login from "./Pages/Login";
import AdminDashboard from "./Pages/AdminDashboard";
import PaymentWebhookResponse from "./Pages/handlePaymentWebhookResponse";
import LawyerProfile from "./Pages/LawyerProfile";
import LawyerDashboard from "./Pages/dashboard/LawyerDashboard";
import Register from "./Pages/Register";
import DashboardLayout from "./layouts/DashboardLayout";
import OfficeSettings from "./Pages/dashboard/OfficeSettings";
import LawyerInvites from "./Pages/dashboard/LawyerInvites";
import OfficeMembers from "./Pages/dashboard/OfficeMembers";
import CasesPage from "./Pages/dashboard/Cases";
import CaseDetailsPage from "./Pages/dashboard/CaseDetails";
import TasksPage from "./Pages/dashboard/Tasks";
import TaskDetailsPage from "./Pages/dashboard/TaskDetails";
import ClientsPage from "./Pages/dashboard/Clients";
import ClientDetailsPage from "./Pages/dashboard/ClientDetails";
import DocumentsPage from "./Pages/dashboard/Documents";
import BooksPage from "./Pages/Books";
import RefundPolicy from "./Pages/RefundPolicy";

gsap.registerPlugin(ScrollTrigger);

function App(): React.ReactElement {
  useEffect(() => {
    const sections = gsap.utils.toArray<HTMLElement>(".section");

    sections.forEach((section) => {
      gsap.fromTo(
        section,
        { y: 100, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: section,
            start: "top 80%",
          },
        },
      );
    });
    const lenis = new Lenis({
      duration: 1,
      lerp: 0.4,
    });

    function raf(time: number) {
      lenis.raf(time);
      ScrollTrigger.update();
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    lenis.on("scroll", ScrollTrigger.update);
  }, []);

  return (
    <div
      className="min-h-screen bg-[#F9FAFB]"
      id="smooth-wrapper"
      dir="rtl"
      lang="ar"
    >
      <Toaster position="top-center" theme="dark" closeButton={true} />

      <BrowserRouter>
        <Navbar />
        <Routes>
          {/* Public & Marketing Routes */}
          <Route path="/" element={<AppLayout />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
          <Route path="/refund" element={<RefundPolicy />} />
          <Route path="/portal" element={<LawyerPortal />} />
          <Route path="/profile/:id" element={<LawyerProfile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/payment_webhook" element={<PaymentWebhookResponse />} />

          {/* Admin Management Portal */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/books" element={<BooksPage />} />

          {/* Lawyer Dashboard & Workspace */}
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<LawyerDashboard />} />
            <Route path="/dashboard/profile/:id" element={<LawyerProfile />} />
            <Route path="/dashboard/office/settings" element={<OfficeSettings />} />
            <Route path="/dashboard/office/invites" element={<LawyerInvites />} />
            <Route path="/dashboard/members/:office_id" element={<OfficeMembers />} />

            {/* Cases */}
            <Route path="/dashboard/cases" element={<CasesPage />} />
            <Route path="/dashboard/cases/:office_id" element={<CasesPage />} />

            {/* Clients */}
            <Route path="/dashboard/clients" element={<ClientsPage />} />
            <Route path="/dashboard/clients/:office_id" element={<ClientsPage />} />

            {/* Tasks */}
            <Route path="/dashboard/tasks" element={<TasksPage />} />
            <Route path="/dashboard/tasks/:office_id" element={<TasksPage />} />

            {/* Documents & Templates (Clio Option 3) */}
            <Route path="/dashboard/documents" element={<DocumentsPage />} />
            <Route path="/dashboard/documents/:office_id" element={<DocumentsPage />} />

            {/* Legal Library & Laws Encyclopedia */}
            <Route path="/dashboard/library" element={<BooksPage />} />
          </Route>

          {/* Details Pages */}
          <Route path="/cases/:caseId" element={<CaseDetailsPage />} />
          <Route path="/tasks/:taskId" element={<TaskDetailsPage />} />
          <Route path="/clients/:clientId" element={<ClientDetailsPage />} />
          <Route path="/dashboard/clients/details/:clientId" element={<ClientDetailsPage />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
