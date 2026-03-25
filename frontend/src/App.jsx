import InsightsPage from './pages/InsightsPage';
import FinancialsPage from './pages/FinancialsPage';
import TaxPage from './pages/TaxPage';
import MobilePage from './pages/MobilePage';
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import MobileWorkspacePage from "./pages/MobileWorkspacePage";
import BranchPerformancePage from "./pages/BranchPerformancePage";
import BranchKpisPage from "./pages/BranchKpisPage";
import SettingsPage from "./pages/SettingsPage";
import DocumentNumberingPage from "./pages/DocumentNumberingPage";
import ProductsPage from "./pages/ProductsPage";
import SimpleCrudPage from "./pages/SimpleCrudPage";
import TransactionsPage from "./pages/TransactionsPage";
import StockPage from "./pages/StockPage";
import ExpensesPage from "./pages/ExpensesPage";
import EmployeesPage from "./pages/EmployeesPage";
import PayrollPage from "./pages/PayrollPage";
import ExcelPage from "./pages/ExcelPage";
import BackupPage from "./pages/BackupPage";
import UsersPage from "./pages/UsersPage";
import StatementsPage from "./pages/StatementsPage";
import InvoicePage from "./pages/InvoicePage";
import ReleaseNotesPage from "./pages/ReleaseNotesPage";
import ScanPage from "./pages/ScanPage";
import LabelsPage from "./pages/LabelsPage";
import PaymentsPage from "./pages/PaymentsPage";
import ReportsPage from "./pages/ReportsPage";
import ReportBuilderPage from "./pages/ReportBuilderPage";
import AuditPage from "./pages/AuditPage";
import AuditCompliancePage from "./pages/AuditCompliancePage";
import ActivityPage from "./pages/ActivityPage";
import AccountingPage from "./pages/AccountingPage";
import AccountingEnginePage from "./pages/AccountingEnginePage";
import MobileHubPage from "./pages/MobileHubPage";
import MobileSalesPage from "./pages/MobileSalesPage";
import MigrationsPage from "./pages/MigrationsPage";
import DashboardSettingsPage from "./pages/DashboardSettingsPage";
import ReceiptPage from "./pages/ReceiptPage";
import OperationsPage from "./pages/OperationsPage";
import IntegrationsPage from "./pages/IntegrationsPage";
import ImportHelperPage from "./pages/ImportHelperPage";
import WorkspacePage from "./pages/WorkspacePage";
import UiUxPage from "./pages/UiUxPage";
import UiCustomizerPage from "./pages/UiCustomizerPage";
import DarkModePage from "./pages/DarkModePage";
import ThemePresetsPage from "./pages/ThemePresetsPage";
import ThemeProfilePage from "./pages/ThemeProfilePage";
import ThemeExchangePage from "./pages/ThemeExchangePage";
import UserThemePage from "./pages/UserThemePage";
import NotificationsPage from "./pages/NotificationsPage";
import ProfitIntelligencePage from "./pages/ProfitIntelligencePage";
import ForecastingPage from "./pages/ForecastingPage";
import ProcurementPage from "./pages/ProcurementPage";
import DraftPurchaseOrdersPage from "./pages/DraftPurchaseOrdersPage";
import StockTransferPage from "./pages/StockTransferPage";
import WarehouseAssignmentPage from "./pages/WarehouseAssignmentPage";
import TransferControlPage from "./pages/TransferControlPage";
import ScopePage from "./pages/ScopePage";
import ScopedReportsPage from "./pages/ScopedReportsPage";
import PermissionsPage from "./pages/PermissionsPage";
import UserScopePage from "./pages/UserScopePage";
import ScopeEnforcementPage from "./pages/ScopeEnforcementPage";
import TransactionEnforcementPage from "./pages/TransactionEnforcementPage";
import ScopedExportsPage from "./pages/ScopedExportsPage";
import ScopedOpsPage from "./pages/ScopedOpsPage";
import OrganizationPage from "./pages/OrganizationPage";
import OfflineSyncPage from "./pages/OfflineSyncPage";
import SmartNotificationsPage from "./pages/SmartNotificationsPage";
import QualityControlPage from "./pages/QualityControlPage";
import ReturnsManagementPage from "./pages/ReturnsManagementPage";
import SalesTargetsPage from "./pages/SalesTargetsPage";
import CrmOpportunitiesPage from "./pages/CrmOpportunitiesPage";
import PurchaseAgreementsPage from "./pages/PurchaseAgreementsPage";
import ServiceOrdersPage from "./pages/ServiceOrdersPage";
import EquipmentTrackingPage from "./pages/EquipmentTrackingPage";
import DeliveryDispatchPage from "./pages/DeliveryDispatchPage";
import ExecutiveDashboardPage from "./pages/ExecutiveDashboardPage";
import MigrationToolsPage from "./pages/MigrationToolsPage";
import PermissionsMatrixPage from "./pages/PermissionsMatrixPage";
import SystemHealthPage from "./pages/SystemHealthPage";
import InventoryValuationPage from "./pages/InventoryValuationPage";
import CollectionsPage from "./pages/CollectionsPage";
import PayablesPage from "./pages/PayablesPage";
import ApprovalCenterPage from "./pages/ApprovalCenterPage";
import MobileTechnicianPage from "./pages/MobileTechnicianPage";
import AdvancedDashboardPage from './pages/AdvancedDashboardPage';
import TreasuryPage from './pages/TreasuryPage';
import BudgetingPage from './pages/BudgetingPage';
import ReportingPage from './pages/ReportingPage';
import CRMPage from './pages/CRMPage';
import AutomationEnginePage from './pages/AutomationEnginePage';
import { getToken } from "./api";
import { canAccess, fetchCurrentUser } from "./auth";

export default function App() {
  const { i18n, t } = useTranslation();
  const [loggedIn, setLoggedIn] = useState(!!getToken());
  const [page, setPage] = useState("dashboard");
  const [currentUser, setCurrentUser] = useState(null);

  const direction = useMemo(() => (i18n.language === "ar" ? "rtl" : "ltr"), [i18n.language]);

  useEffect(() => {
    if (loggedIn) {
      fetchCurrentUser()
        .then(setCurrentUser)
        .catch(() => setLoggedIn(false));
    } else {
      setCurrentUser(null);
    }
  }, [loggedIn]);

  if (!loggedIn) {
    return (
      <div dir={direction}>
        <LoginPage onLogin={() => setLoggedIn(true)} />
      </div>
    );
  }

  function denied() {
    return <div className="panel">{t("accessDenied")}</div>;
  }

  function renderPage() {
    if (!canAccess(currentUser, page)) return denied();
    if (page === "dashboard") return <DashboardPage />;
    if (page === "branch_performance") return <BranchPerformancePage />;
    if (page === "branch_kpis") return <BranchKpisPage />;
    if (page === "products") return <ProductsPage />;
    if (page === "scan") return <ScanPage />;
    if (page === "labels") return <LabelsPage />;
    if (page === "customer_payments") return <PaymentsPage type="customer" />;
    if (page === "supplier_payments") return <PaymentsPage type="supplier" />;
    if (page === "reports_center") return <ReportsPage />;
    if (page === "audit_logs") return <AuditPage />;
    if (page === "activity_dashboard") return <ActivityPage />;
    if (page === "accounting") return <AccountingPage />;
    if (page === "accounting_engine") return <AccountingEnginePage />;
    if (page === "mobile_hub") return <MobileHubPage setPage={setPage} />;
    if (page === "mobile_sales") return <MobileSalesPage />;
    if (page === "migrations") return <MigrationsPage />;
    if (page === "dashboard_settings") return <DashboardSettingsPage />;
    if (page === "receipt_printer") return <ReceiptPage />;
    if (page === "operations") return <OperationsPage />;
    if (page === "integrations") return <IntegrationsPage />;
    if (page === "import_helper") return <ImportHelperPage />;
    if (page === "workspace") return <WorkspacePage />;
    if (page === "ui_ux") return <UiUxPage />;
    if (page === "ui_customizer") return <UiCustomizerPage />;
    if (page === "dark_mode") return <DarkModePage />;
    if (page === "theme_presets") return <ThemePresetsPage />;
    if (page === "theme_profile") return <ThemeProfilePage />;
    if (page === "theme_exchange") return <ThemeExchangePage />;
    if (page === "user_theme") return <UserThemePage />;
    if (page === "notifications") return <NotificationsPage />;
    if (page === "profit_intelligence") return <ProfitIntelligencePage />;
    if (page === "forecasting") return <ForecastingPage />;
    if (page === "procurement") return <ProcurementPage />;
    if (page === "draft_purchase_orders") return <DraftPurchaseOrdersPage />;
    if (page === "stock_transfer") return <StockTransferPage />;
    if (page === "warehouse_assignment") return <WarehouseAssignmentPage />;
    if (page === "transfer_control") return <TransferControlPage />;
    if (page === "scope") return <ScopePage />;
    if (page === "scoped_reports") return <ScopedReportsPage />;
    if (page === "permissions") return <PermissionsPage />;
    if (page === "user_scope") return <UserScopePage />;
    if (page === "scope_enforcement") return <ScopeEnforcementPage />;
    if (page === "transaction_enforcement") return <TransactionEnforcementPage />;
    if (page === "scoped_exports") return <ScopedExportsPage />;
    if (page === "scoped_ops") return <ScopedOpsPage />;
    if (page === "organization") return <OrganizationPage />;
    if (page === "offline_sync") return <OfflineSyncPage />;
    if (page === "warehouses") {
      return (
        <SimpleCrudPage
          title={t("warehouses")}
          endpoint="/warehouses"
          t={t}
          fields={[
            { key: "name", label: t("name") },
            { key: "location", label: t("location") },
          ]}
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: t("name") },
            { key: "location", label: t("location") },
          ]}
        />
      );
    }
    if (page === "customers") {
      return (
        <SimpleCrudPage
          title={t("customers")}
          endpoint="/customers"
          t={t}
          fields={[
            { key: "name", label: t("name") },
            { key: "phone", label: t("phone") },
            { key: "email", label: t("email") },
            { key: "address", label: t("address") },
          ]}
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: t("name") },
            { key: "phone", label: t("phone") },
            { key: "email", label: t("email") },
            { key: "balance", label: t("balance") },
          ]}
        />
      );
    }
    if (page === "suppliers") {
      return (
        <SimpleCrudPage
          title={t("suppliers")}
          endpoint="/suppliers"
          t={t}
          fields={[
            { key: "name", label: t("name") },
            { key: "phone", label: t("phone") },
            { key: "email", label: t("email") },
            { key: "address", label: t("address") },
          ]}
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: t("name") },
            { key: "phone", label: t("phone") },
            { key: "email", label: t("email") },
            { key: "balance", label: t("balance") },
          ]}
        />
      );
    }
    if (page === "stock") return <StockPage />;
    if (page === "sales") return <TransactionsPage title={t("sales")} endpoint="/sales" type="sale" t={t} />;
    if (page === "purchases") return <TransactionsPage title={t("purchases")} endpoint="/purchases" type="purchase" t={t} />;
    if (page === "expenses") return <ExpensesPage />;
    if (page === "employees") return <EmployeesPage />;
    if (page === "payroll") return <PayrollPage />;
    if (page === "settings") return <SettingsPage />;
    if (page === "document_numbering") return <DocumentNumberingPage />;
    if (page === "excel") return <ExcelPage />;
    if (page === "backup") return <BackupPage />;
    if (page === "users") return <UsersPage />;
    if (page === "customer_statement") return <StatementsPage type="customer" />;
    if (page === "supplier_statement") return <StatementsPage type="supplier" />;
    if (page === "sales_invoice") return <InvoicePage type="sale" />;
    if (page === "purchase_invoice") return <InvoicePage type="purchase" />;
    if (page === "release_notes") return <ReleaseNotesPage />;
    if (page === "smart_notifications") return <SmartNotificationsPage />;
    if (page === "quality_control") return <QualityControlPage />;
    if (page === "returns_management") return <ReturnsManagementPage />;
    if (page === "sales_targets") return <SalesTargetsPage />;
    if (page === "crm_opportunities") return <CrmOpportunitiesPage />;
    if (page === "purchase_agreements") return <PurchaseAgreementsPage />;
    if (page === "service_orders") return <ServiceOrdersPage />;
    if (page === "equipment_tracking") return <EquipmentTrackingPage />;
    if (page === "delivery_dispatch") return <DeliveryDispatchPage />;
    if (page === "executive_dashboard") return <ExecutiveDashboardPage />;
    if (page === "migration_tools") return <MigrationToolsPage />;
    if (page === "permissions_matrix") return <PermissionsMatrixPage />;
    if (page === "system_health") return <SystemHealthPage />;
    if (page === "inventory_valuation") return <InventoryValuationPage />;
    if (page === "collections") return <CollectionsPage />;
    if (page === "payables") return <PayablesPage />;
    if (page === "approval_center") return <ApprovalCenterPage />;
    if (page === "mobile_technician") return <MobileTechnicianPage />;
    if (page === "advanced_dashboard") return <AdvancedDashboardPage />;
    if (page === "treasury") return <TreasuryPage />;
    if (page === "budgeting") return <BudgetingPage />;
    if (page === "reporting") return <ReportingPage />;
    if (page === "crm") return <CRMPage />;
    if (page === "automation_engine") return <AutomationEnginePage />;
    if (page === "tax") return <TaxPage />;
    if (page === "financials") return <FinancialsPage />;
    if (page === "insights") return <InsightsPage />;
    return <div className="table-placeholder">{t("sectionPending")}</div>;
  }

  return (
    <div dir={direction} className="app-shell">
      <Sidebar setPage={setPage} currentUser={currentUser} />
      <div className="content">
        <Topbar onLogout={() => setLoggedIn(false)} title={t(page)} currentUser={currentUser} />
        <div className="page">{renderPage()}</div>
      </div>
    </div>
  );
}
