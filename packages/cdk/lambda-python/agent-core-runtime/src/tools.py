"""Tool management for the agent core runtime."""

import json
import logging
import os
from datetime import datetime
from typing import Any

from mcp import StdioServerParameters, stdio_client
from strands import tool
from strands.tools.mcp import MCPClient

from .config import get_uv_environment

logger = logging.getLogger(__name__)


@tool
def current_time() -> str:
    """Get the current date and time in ISO format."""
    return datetime.now().isoformat()


class ToolManager:
    """Manages tools including MCP tools and built-in tools."""

    def __init__(self):
        self.mcp_tools = None
        self.session_id = None
        self.trace_id = None
        self._built_in_tools = [current_time]

    def set_session_info(self, session_id: str, trace_id: str):
        """Set session and trace IDs for tool operations"""
        self.session_id = session_id
        self.trace_id = trace_id

    def load_mcp_tools_by_names(self, server_names: list[str]) -> list[Any]:
        """Load MCP tools using mcp-remote for all servers"""
        if not server_names:
            return []

        try:
            mcp_servers_env = os.environ.get("MCP_SERVERS")
            if mcp_servers_env:
                available_servers = json.loads(mcp_servers_env)
            else:
                with open("mcp.json") as f:
                    mcp_config = json.load(f)
                available_servers = mcp_config.get("mcpServers", {})

            mcp_clients = []
            uv_env = get_uv_environment()

            for server_name in server_names:
                if server_name not in available_servers or server_name == "current_time":
                    continue

                server_config = available_servers[server_name]
                try:
                    client = MCPClient(
                        lambda: stdio_client(
                            StdioServerParameters(
                                command=server_config["command"],
                                args=server_config.get("args", []),
                                env={**uv_env, **server_config.get("env", {})},
                            )
                        )
                    )
                    client.start()
                    mcp_clients.append(client)
                except Exception as e:
                    logger.error(f"Error creating MCP client for {server_name}: {e}")

            dynamic_tools = sum([c.list_tools_sync() for c in mcp_clients], [])
            logger.info(f"Loaded {len(dynamic_tools)} MCP tools from {len(mcp_clients)} servers")
            return dynamic_tools

        except Exception as e:
            logger.error(f"Error loading MCP tools by names: {e}")
            return []

    def get_tools_with_options(self, code_execution_enabled: bool = False, mcp_servers=None) -> list[Any]:
        """Get tools with optional MCP servers."""
        all_tools = self._built_in_tools.copy()

        if isinstance(mcp_servers, list) and mcp_servers:
            mcp_tools = self.load_mcp_tools_by_names(mcp_servers)
            all_tools.extend(mcp_tools)

        logger.info(f"Total tools loaded: {len(all_tools)}")
        return all_tools
