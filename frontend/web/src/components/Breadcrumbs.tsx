import { useLocation, Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

// Map paths to readable names
const routeNames: Record<string, string> = {
    "admin": "Dashboard",
    "lenders": "Prestamistas",
    "clients": "Clientes",
    "locations": "Mapa en Vivo",
    "settings": "Configuración",
    "create": "Nuevo",
    "edit": "Editar"
};

const Breadcrumbs = () => {
    const location = useLocation();
    const paths = location.pathname.split("/").filter(Boolean);

    return (
        <div className="row" style={{ gap: "8px", fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "16px" }}>
            <Link to="/admin" className="row hover-link" style={{ color: "var(--text-muted)" }}>
                <Home size={14} />
            </Link>
            {paths.map((p, i) => {
                const isLast = i === paths.length - 1;
                const pathUrl = `/${paths.slice(0, i + 1).join("/")}`;
                const name = routeNames[p] || p;

                return (
                    <div key={p} className="row" style={{ gap: "8px" }}>
                        <ChevronRight size={14} />
                        {isLast ? (
                            <span style={{ color: "var(--text-main)", fontWeight: 500, textTransform: "capitalize" }}>{name}</span>
                        ) : (
                            <Link to={pathUrl} className="hover-link" style={{ color: "var(--text-muted)", textTransform: "capitalize" }}>
                                {name}
                            </Link>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default Breadcrumbs;
