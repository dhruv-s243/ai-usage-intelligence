from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import datetime
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType

class BaseProviderAdapter(ABC):
    provider_slug: str = ""
    provider_name: str = ""

    @abstractmethod
    async def sync_api_usage(
        self,
        api_key: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        extra_config: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        """Fetch usage directly from official provider API if supported."""
        pass

    @abstractmethod
    def parse_export(
        self,
        content: str,
        filename: str,
        extra_meta: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        """Parse exported CSV/JSON usage reports."""
        pass

    @abstractmethod
    def parse_local_logs(
        self,
        log_path: str,
        extra_meta: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        """Parse local application log files where supported and documented."""
        pass

    @abstractmethod
    def get_capabilities(self) -> Dict[str, Any]:
        """Return provider integration status and supported capabilities."""
        pass
